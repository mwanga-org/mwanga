#![no_std]

mod errors;
mod events;
mod rules;
#[cfg(test)]
mod test;
mod types;

use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, BytesN, Env, Vec};

use crate::errors::Error;
use crate::events::{
    LeaseCancelled, LeaseCreated, LeaseOwned, PausedChanged, PaymentRecorded, TokenIssued,
};
use crate::rules::{
    is_valid_days_count, is_valid_device_hash, is_valid_next_count, is_valid_ownership_count,
    is_valid_price, is_valid_start_count, is_valid_sync_count, is_valid_total_days, payment_amount,
    MAX_DAYS_PER_PAYMENT, MAX_INDEX_ENTRIES, MAX_TOKEN_DAYS, MAX_TOKEN_VALUE, MIN_DAYS_PER_PAYMENT,
    MIN_TOKEN_DAYS, OWNERSHIP_VALUE, SYNC_VALUE, TTL_EXTEND_TO, TTL_THRESHOLD,
};
use crate::types::{Config, DataKey, Lease, Status, TokenKind, TokenRecord};

#[contract]
pub struct MwangaLease;

#[contractimpl]
impl MwangaLease {
    pub fn __constructor(env: Env, owner: Address, usdc: Address) {
        let config = Config {
            owner,
            usdc,
            paused: false,
        };
        env.storage().persistent().set(&DataKey::Config, &config);
        env.storage().persistent().set(&DataKey::NextLeaseId, &1u64);
        Self::extend_key(&env, &DataKey::Config);
        Self::extend_key(&env, &DataKey::NextLeaseId);
        Self::extend_instance(&env);
    }

    pub fn set_paused(env: Env, paused: bool) -> Result<(), Error> {
        let mut config = Self::load_config(&env);
        config.owner.require_auth();
        config.paused = paused;
        env.storage().persistent().set(&DataKey::Config, &config);
        Self::extend_key(&env, &DataKey::Config);
        Self::extend_instance(&env);
        PausedChanged { paused }.publish(&env);
        Ok(())
    }

    pub fn create_lease(
        env: Env,
        operator: Address,
        customer: Address,
        device_hash: BytesN<32>,
        price_per_day7: i128,
        total_days: u32,
        start_count: u32,
    ) -> Result<u64, Error> {
        let config = Self::load_config(&env);
        if config.paused {
            return Err(Error::Paused);
        }
        operator.require_auth();
        if !is_valid_price(price_per_day7) {
            return Err(Error::InvalidPrice);
        }
        if !is_valid_total_days(total_days) {
            return Err(Error::InvalidTotalDays);
        }
        if !is_valid_start_count(start_count) {
            return Err(Error::InvalidStartCount);
        }
        if !is_valid_device_hash(&device_hash) {
            return Err(Error::InvalidDevice);
        }

        let id: u64 = env
            .storage()
            .persistent()
            .get(&DataKey::NextLeaseId)
            .unwrap_or(1);
        let next_id = id.checked_add(1).ok_or(Error::MathOverflow)?;
        let now = env.ledger().timestamp();
        let lease = Lease {
            id,
            operator: operator.clone(),
            customer: customer.clone(),
            device_hash: device_hash.clone(),
            price_per_day7,
            total_days,
            paid_days: 0,
            token_days: 0,
            start_count,
            last_token_count: start_count,
            token_seq: 0,
            status: Status::Active,
            created_at: now,
        };

        env.storage().persistent().set(&DataKey::Lease(id), &lease);
        Self::extend_key(&env, &DataKey::Lease(id));

        env.storage()
            .persistent()
            .set(&DataKey::NextLeaseId, &next_id);
        Self::extend_key(&env, &DataKey::NextLeaseId);

        // Cap index vectors so a third party cannot grow them without bound.
        let mut operator_leases: Vec<u64> = env
            .storage()
            .persistent()
            .get(&DataKey::OperatorLeases(operator.clone()))
            .unwrap_or_else(|| Vec::<u64>::new(&env));
        if operator_leases.len() < MAX_INDEX_ENTRIES {
            operator_leases.push_back(id);
            env.storage()
                .persistent()
                .set(&DataKey::OperatorLeases(operator.clone()), &operator_leases);
            Self::extend_key(&env, &DataKey::OperatorLeases(operator.clone()));
        }

        let mut customer_leases: Vec<u64> = env
            .storage()
            .persistent()
            .get(&DataKey::CustomerLeases(customer.clone()))
            .unwrap_or_else(|| Vec::<u64>::new(&env));
        if customer_leases.len() < MAX_INDEX_ENTRIES {
            customer_leases.push_back(id);
            env.storage()
                .persistent()
                .set(&DataKey::CustomerLeases(customer.clone()), &customer_leases);
            Self::extend_key(&env, &DataKey::CustomerLeases(customer.clone()));
        }

        Self::extend_instance(&env);
        LeaseCreated {
            lease_id: id,
            operator,
            customer,
            device_hash,
            price_per_day7,
            total_days,
            start_count,
        }
        .publish(&env);
        Ok(id)
    }

    pub fn pay(env: Env, customer: Address, lease_id: u64, days: u32) -> Result<i128, Error> {
        let config = Self::load_config(&env);
        if config.paused {
            return Err(Error::Paused);
        }
        let mut lease = Self::load_lease(&env, lease_id)?;
        customer.require_auth();
        if customer != lease.customer {
            return Err(Error::NotCustomer);
        }
        if lease.status != Status::Active {
            return Err(Error::LeaseNotActive);
        }
        if !(MIN_DAYS_PER_PAYMENT..=MAX_DAYS_PER_PAYMENT).contains(&days) {
            return Err(Error::InvalidDays);
        }
        let paid_days = lease
            .paid_days
            .checked_add(days)
            .ok_or(Error::MathOverflow)?;
        if paid_days > lease.total_days {
            return Err(Error::ExceedsLease);
        }
        let amount7 = payment_amount(lease.price_per_day7, days)?;

        let token = TokenClient::new(&env, &config.usdc);
        token.transfer(&lease.customer, &lease.operator, &amount7);

        lease.paid_days = paid_days;
        env.storage()
            .persistent()
            .set(&DataKey::Lease(lease_id), &lease);
        Self::extend_key(&env, &DataKey::Lease(lease_id));
        Self::extend_instance(&env);
        PaymentRecorded {
            lease_id,
            customer,
            days,
            amount7,
            paid_days,
        }
        .publish(&env);
        Ok(amount7)
    }

    pub fn issue_token(
        env: Env,
        operator: Address,
        lease_id: u64,
        kind: TokenKind,
        days: u32,
        count: u32,
        token: u32,
    ) -> Result<u32, Error> {
        let config = Self::load_config(&env);
        if config.paused {
            return Err(Error::Paused);
        }
        let mut lease = Self::load_lease(&env, lease_id)?;
        operator.require_auth();
        if operator != lease.operator {
            return Err(Error::NotOperator);
        }
        if lease.status != Status::Active {
            return Err(Error::LeaseNotActive);
        }
        if token > MAX_TOKEN_VALUE {
            return Err(Error::InvalidToken);
        }
        if !is_valid_next_count(lease.last_token_count, count) {
            return Err(Error::InvalidTokenCount);
        }

        let value: u32 = match kind {
            TokenKind::Days => {
                if !(MIN_TOKEN_DAYS..=MAX_TOKEN_DAYS).contains(&days) {
                    return Err(Error::InvalidDays);
                }
                if !is_valid_days_count(count) {
                    return Err(Error::InvalidTokenCount);
                }
                let next_token_days = lease
                    .token_days
                    .checked_add(days)
                    .ok_or(Error::MathOverflow)?;
                if next_token_days > lease.paid_days {
                    return Err(Error::CreditExceeded);
                }
                lease.token_days = next_token_days;
                days
            }
            TokenKind::Ownership => {
                if days != 0 {
                    return Err(Error::InvalidDays);
                }
                if !is_valid_ownership_count(count) {
                    return Err(Error::InvalidTokenCount);
                }
                if lease.paid_days != lease.total_days {
                    return Err(Error::NotFullyPaid);
                }
                lease.status = Status::Owned;
                OWNERSHIP_VALUE
            }
            TokenKind::Sync => {
                if days != 0 {
                    return Err(Error::InvalidDays);
                }
                if !is_valid_sync_count(count) {
                    return Err(Error::InvalidTokenCount);
                }
                SYNC_VALUE
            }
        };

        let seq = lease.token_seq.checked_add(1).ok_or(Error::MathOverflow)?;
        lease.token_seq = seq;
        lease.last_token_count = count;
        let now = env.ledger().timestamp();
        let record = TokenRecord {
            lease_id,
            seq,
            kind,
            value,
            count,
            token,
            issued_at: now,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Lease(lease_id), &lease);
        Self::extend_key(&env, &DataKey::Lease(lease_id));
        env.storage()
            .persistent()
            .set(&DataKey::Token(lease_id, seq), &record);
        Self::extend_key(&env, &DataKey::Token(lease_id, seq));
        Self::extend_instance(&env);

        TokenIssued {
            lease_id,
            seq,
            kind,
            value,
            count,
            token,
        }
        .publish(&env);
        if kind == TokenKind::Ownership {
            LeaseOwned {
                lease_id,
                seq,
                count,
                token,
            }
            .publish(&env);
        }
        Ok(seq)
    }

    pub fn cancel_lease(env: Env, operator: Address, lease_id: u64) -> Result<(), Error> {
        let mut lease = Self::load_lease(&env, lease_id)?;
        operator.require_auth();
        if operator != lease.operator {
            return Err(Error::NotOperator);
        }
        if lease.status != Status::Active {
            return Err(Error::LeaseNotActive);
        }
        if lease.paid_days != 0 {
            return Err(Error::LeaseHasPayments);
        }
        lease.status = Status::Cancelled;
        env.storage()
            .persistent()
            .set(&DataKey::Lease(lease_id), &lease);
        Self::extend_key(&env, &DataKey::Lease(lease_id));
        Self::extend_instance(&env);
        LeaseCancelled { lease_id }.publish(&env);
        Ok(())
    }

    pub fn get_config(env: Env) -> Config {
        let config = Self::load_config(&env);
        Self::extend_key(&env, &DataKey::Config);
        Self::extend_instance(&env);
        config
    }

    pub fn get_lease(env: Env, lease_id: u64) -> Result<Lease, Error> {
        let lease = Self::load_lease(&env, lease_id)?;
        Self::extend_instance(&env);
        Ok(lease)
    }

    pub fn get_token(env: Env, lease_id: u64, seq: u32) -> Result<TokenRecord, Error> {
        Self::load_lease(&env, lease_id)?;
        let record = env
            .storage()
            .persistent()
            .get(&DataKey::Token(lease_id, seq))
            .ok_or(Error::LeaseNotFound)?;
        Self::extend_key(&env, &DataKey::Token(lease_id, seq));
        Self::extend_instance(&env);
        Ok(record)
    }

    pub fn list_tokens(env: Env, lease_id: u64) -> Result<Vec<TokenRecord>, Error> {
        let lease = Self::load_lease(&env, lease_id)?;
        let mut records = Vec::<TokenRecord>::new(&env);
        for seq in 1..=lease.token_seq {
            let record = env
                .storage()
                .persistent()
                .get(&DataKey::Token(lease_id, seq))
                .ok_or(Error::LeaseNotFound)?;
            Self::extend_key(&env, &DataKey::Token(lease_id, seq));
            records.push_back(record);
        }
        Self::extend_instance(&env);
        Ok(records)
    }

    pub fn list_operator_leases(env: Env, operator: Address) -> Vec<u64> {
        let key = DataKey::OperatorLeases(operator);
        let leases: Vec<u64> = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| Vec::<u64>::new(&env));
        if env.storage().persistent().has(&key) {
            Self::extend_key(&env, &key);
        }
        Self::extend_instance(&env);
        leases
    }

    pub fn list_customer_leases(env: Env, customer: Address) -> Vec<u64> {
        let key = DataKey::CustomerLeases(customer);
        let leases: Vec<u64> = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| Vec::<u64>::new(&env));
        if env.storage().persistent().has(&key) {
            Self::extend_key(&env, &key);
        }
        Self::extend_instance(&env);
        leases
    }

    pub fn lease_count(env: Env) -> u64 {
        let next_id: u64 = env
            .storage()
            .persistent()
            .get(&DataKey::NextLeaseId)
            .unwrap_or(1);
        Self::extend_key(&env, &DataKey::NextLeaseId);
        Self::extend_instance(&env);
        next_id.saturating_sub(1)
    }

    fn load_config(env: &Env) -> Config {
        let config: Config = env
            .storage()
            .persistent()
            .get(&DataKey::Config)
            .expect("config not initialized");
        Self::extend_key(env, &DataKey::Config);
        config
    }

    fn load_lease(env: &Env, lease_id: u64) -> Result<Lease, Error> {
        let lease: Lease = env
            .storage()
            .persistent()
            .get(&DataKey::Lease(lease_id))
            .ok_or(Error::LeaseNotFound)?;
        Self::extend_key(env, &DataKey::Lease(lease_id));
        Ok(lease)
    }

    fn extend_key(env: &Env, key: &DataKey) {
        env.storage()
            .persistent()
            .extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND_TO);
    }

    fn extend_instance(env: &Env) {
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
    }
}
