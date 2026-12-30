use soroban_sdk::xdr::ContractEvent;
use soroban_sdk::{
    testutils::{storage::Persistent as _, Address as _, Events as _, Ledger as _},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env, Event as _, Vec,
};

use crate::errors::Error;
use crate::events::{
    LeaseCancelled, LeaseCreated, LeaseOwned, PausedChanged, PaymentRecorded, TokenIssued,
};
use crate::rules::{
    is_valid_days_count, is_valid_device_hash, is_valid_next_count, is_valid_ownership_count,
    is_valid_price, is_valid_start_count, is_valid_sync_count, is_valid_total_days, payment_amount,
    MAX_DAYS_PER_PAYMENT, MAX_INDEX_ENTRIES, MAX_PRICE_PER_DAY7, MAX_START_COUNT, MAX_TOKEN_DAYS,
    MAX_TOKEN_VALUE, MIN_PRICE_PER_DAY7, OWNERSHIP_VALUE, SYNC_VALUE, TTL_EXTEND_TO,
};
use crate::types::{Config, DataKey, Lease, Status, TokenKind, TokenRecord};
use crate::{MwangaLease, MwangaLeaseClient};

fn setup_unmocked(env: &Env) -> (Address, Address, Address) {
    let owner = Address::generate(env);
    let sac_admin = Address::generate(env);
    let sac = env.register_stellar_asset_contract_v2(sac_admin);
    let usdc = sac.address();
    let contract_id = env.register(MwangaLease, (&owner, &usdc));
    (owner, usdc, contract_id)
}

fn setup(env: &Env) -> (Address, Address, Address) {
    env.mock_all_auths();
    setup_unmocked(env)
}

fn device_hash(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[7u8; 32])
}

fn create_lease(
    env: &Env,
    client: &MwangaLeaseClient<'_>,
    operator: &Address,
    customer: &Address,
    price_per_day7: i128,
    total_days: u32,
    start_count: u32,
) -> u64 {
    client.create_lease(
        operator,
        customer,
        &device_hash(env),
        &price_per_day7,
        &total_days,
        &start_count,
    )
}

fn mint(env: &Env, usdc: &Address, to: &Address, amount: i128) {
    StellarAssetClient::new(env, usdc).mint(to, &amount);
}

fn usdc_balance(env: &Env, usdc: &Address, address: &Address) -> i128 {
    TokenClient::new(env, usdc).balance(address)
}

fn assert_events(env: &Env, contract_id: &Address, expected: &[ContractEvent]) {
    let all = env.events().all().filter_by_contract(contract_id);
    let actual = all.events();
    assert!(actual.len() >= expected.len());
    assert_eq!(&actual[actual.len() - expected.len()..], expected);
}

#[test]
fn constructor_initializes_config_and_empty_views() {
    let env = Env::default();
    let (owner, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);

    assert_eq!(
        client.get_config(),
        Config {
            owner,
            usdc,
            paused: false,
        }
    );
    assert_eq!(client.lease_count(), 0);
    let other = Address::generate(&env);
    assert_eq!(client.list_operator_leases(&other), Vec::<u64>::new(&env));
    assert_eq!(client.list_customer_leases(&other), Vec::<u64>::new(&env));
    assert_eq!(client.try_get_lease(&1), Err(Ok(Error::LeaseNotFound)));
    assert_eq!(client.try_get_token(&1, &1), Err(Ok(Error::LeaseNotFound)));
    assert_eq!(client.try_list_tokens(&1), Err(Ok(Error::LeaseNotFound)));
}

#[test]
fn create_lease_stores_lease_indexes_and_event() {
    let env = Env::default();
    let (_, _, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    env.ledger().with_mut(|li| li.timestamp = 1_700_000_123);

    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    assert_eq!(lease_id, 1);
    assert_events(
        &env,
        &contract_id,
        &[LeaseCreated {
            lease_id: 1,
            operator: operator.clone(),
            customer: customer.clone(),
            device_hash: device_hash(&env),
            price_per_day7: 5_000_000,
            total_days: 14,
            start_count: 0,
        }
        .to_xdr(&env, &contract_id)],
    );
    assert_eq!(client.lease_count(), 1);
    let lease = client.get_lease(&lease_id);
    assert_eq!(
        lease,
        Lease {
            id: 1,
            operator: operator.clone(),
            customer: customer.clone(),
            device_hash: device_hash(&env),
            price_per_day7: 5_000_000,
            total_days: 14,
            paid_days: 0,
            token_days: 0,
            start_count: 0,
            last_token_count: 0,
            token_seq: 0,
            status: Status::Active,
            created_at: 1_700_000_123,
        }
    );
    assert_eq!(client.list_operator_leases(&operator), vec![&env, 1u64]);
    assert_eq!(client.list_customer_leases(&customer), vec![&env, 1u64]);
    assert_eq!(client.list_tokens(&lease_id), Vec::<TokenRecord>::new(&env));

    let second_id = create_lease(&env, &client, &operator, &customer, 10_000_000, 30, 1);
    assert_eq!(second_id, 2);
    assert_eq!(client.lease_count(), 2);
    assert_eq!(
        client.list_operator_leases(&operator),
        vec![&env, 1u64, 2u64]
    );
    assert_eq!(
        client.list_customer_leases(&customer),
        vec![&env, 1u64, 2u64]
    );
    assert_eq!(client.get_lease(&2).start_count, 1);
    assert_eq!(client.get_lease(&2).last_token_count, 1);
}

#[test]
fn create_lease_validates_inputs_and_boundaries() {
    let env = Env::default();
    let (_, _, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let hash = device_hash(&env);
    let zero_hash = BytesN::from_array(&env, &[0u8; 32]);

    let bad_price_low = client.try_create_lease(&operator, &customer, &hash, &0, &14, &0);
    let bad_price_high = client.try_create_lease(
        &operator,
        &customer,
        &hash,
        &(MAX_PRICE_PER_DAY7 + 1),
        &14,
        &0,
    );
    assert_eq!(bad_price_low, Err(Ok(Error::InvalidPrice)));
    assert_eq!(bad_price_high, Err(Ok(Error::InvalidPrice)));

    assert_eq!(
        client.try_create_lease(&operator, &customer, &hash, &1, &0, &0),
        Err(Ok(Error::InvalidTotalDays))
    );
    assert_eq!(
        client.try_create_lease(&operator, &customer, &hash, &1, &366, &0),
        Err(Ok(Error::InvalidTotalDays))
    );
    assert_eq!(
        client.try_create_lease(&operator, &customer, &hash, &1, &14, &(MAX_START_COUNT + 1)),
        Err(Ok(Error::InvalidStartCount))
    );
    assert_eq!(
        client.try_create_lease(&operator, &customer, &zero_hash, &1, &14, &0),
        Err(Ok(Error::InvalidDevice))
    );
    assert_eq!(client.lease_count(), 0);

    let id = create_lease(
        &env,
        &client,
        &operator,
        &customer,
        MIN_PRICE_PER_DAY7,
        1,
        MAX_START_COUNT,
    );
    assert_eq!(id, 1);
    let id2 = create_lease(
        &env,
        &client,
        &operator,
        &customer,
        MAX_PRICE_PER_DAY7,
        365,
        0,
    );
    assert_eq!(id2, 2);
    let mut one_byte = [0u8; 32];
    one_byte[31] = 1;
    let hash_one_byte = BytesN::from_array(&env, &one_byte);
    let id3 = client.create_lease(
        &operator,
        &customer,
        &hash_one_byte,
        &MIN_PRICE_PER_DAY7,
        &1,
        &0,
    );
    assert_eq!(id3, 3);
    assert_eq!(client.lease_count(), 3);
}

#[test]
fn create_lease_requires_operator_auth() {
    let env = Env::default();
    let (_, _, contract_id) = setup_unmocked(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let result = client.try_create_lease(
        &operator,
        &customer,
        &device_hash(&env),
        &5_000_000,
        &14,
        &0,
    );
    assert!(result.is_err());
    assert_eq!(client.lease_count(), 0);
}

#[test]
fn pay_moves_usdc_directly_and_updates_state() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    env.ledger().with_mut(|li| li.timestamp = 1_700_000_200);

    let amount = client.pay(&customer, &lease_id, &7);
    assert_eq!(amount, 35_000_000);
    assert_events(
        &env,
        &contract_id,
        &[PaymentRecorded {
            lease_id,
            customer: customer.clone(),
            days: 7,
            amount7: 35_000_000,
            paid_days: 7,
        }
        .to_xdr(&env, &contract_id)],
    );
    assert_eq!(usdc_balance(&env, &usdc, &customer), 965_000_000);
    assert_eq!(usdc_balance(&env, &usdc, &operator), 35_000_000);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.paid_days, 7);
    assert_eq!(lease.token_days, 0);
    assert_eq!(lease.total_days, 14);
    assert_eq!(lease.status, Status::Active);
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);
}

#[test]
fn pay_accepts_all_days_1_to_7_and_rejects_other_days() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 30, 0);

    let mut paid = 0u32;
    for days in 1..=MAX_DAYS_PER_PAYMENT {
        let amount = client.pay(&customer, &lease_id, &days);
        paid += days;
        assert_eq!(amount, 5_000_000i128 * days as i128);
        assert_eq!(client.get_lease(&lease_id).paid_days, paid);
    }
    assert_eq!(paid, 28);
    assert_eq!(usdc_balance(&env, &usdc, &operator), 140_000_000);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    let before_customer = usdc_balance(&env, &usdc, &customer);
    assert_eq!(
        client.try_pay(&customer, &lease_id, &0),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_pay(&customer, &lease_id, &8),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_pay(&customer, &lease_id, &3),
        Err(Ok(Error::ExceedsLease))
    );
    assert_eq!(client.get_lease(&lease_id).paid_days, 28);
    assert_eq!(usdc_balance(&env, &usdc, &customer), before_customer);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn pay_rejects_exceeding_lease_without_moving_funds() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 5, 0);

    assert_eq!(
        client.try_pay(&customer, &lease_id, &7),
        Err(Ok(Error::ExceedsLease))
    );
    assert_eq!(client.get_lease(&lease_id).paid_days, 0);
    assert_eq!(usdc_balance(&env, &usdc, &customer), 100_000_000);
    assert_eq!(usdc_balance(&env, &usdc, &operator), 0);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn pay_requires_customer_auth_and_equality() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let attacker = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    assert_eq!(
        client.try_pay(&attacker, &lease_id, &1),
        Err(Ok(Error::NotCustomer))
    );
    assert_eq!(
        client.try_pay(&operator, &lease_id, &1),
        Err(Ok(Error::NotCustomer))
    );
    assert_eq!(client.get_lease(&lease_id).paid_days, 0);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    env.mock_auths(&[]);
    let no_auth = client.try_pay(&customer, &lease_id, &1);
    assert!(no_auth.is_err());
    assert_eq!(client.get_lease(&lease_id).paid_days, 0);
    assert_eq!(usdc_balance(&env, &usdc, &customer), 100_000_000);
}

#[test]
fn pay_rejects_paused_cancelled_and_owned_leases() {
    let env = Env::default();
    let (owner, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);

    let paused_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.set_paused(&true);
    assert_eq!(
        client.try_pay(&customer, &paused_lease, &1),
        Err(Ok(Error::Paused))
    );
    assert_eq!(client.get_lease(&paused_lease).paid_days, 0);
    client.set_paused(&false);

    let cancelled_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.cancel_lease(&operator, &cancelled_lease);
    assert_eq!(
        client.try_pay(&customer, &cancelled_lease, &1),
        Err(Ok(Error::LeaseNotActive))
    );

    let owned_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &owned_lease, &7);
    client.pay(&customer, &owned_lease, &7);
    client.issue_token(
        &operator,
        &owned_lease,
        &TokenKind::Days,
        &7,
        &2,
        &16_609_796,
    );
    client.issue_token(
        &operator,
        &owned_lease,
        &TokenKind::Days,
        &7,
        &4,
        &490_583_792,
    );
    client.issue_token(
        &operator,
        &owned_lease,
        &TokenKind::Ownership,
        &0,
        &5,
        &129_635_787,
    );
    assert_eq!(client.get_lease(&owned_lease).status, Status::Owned);
    assert_eq!(
        client.try_pay(&customer, &owned_lease, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_cancel_lease(&operator, &owned_lease),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
    let _ = (owner, usdc_balance(&env, &usdc, &operator));
}

#[test]
fn issue_days_token_updates_credit_and_records() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);
    env.ledger().with_mut(|li| li.timestamp = 1_700_000_300);

    let seq = client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &16_609_796);
    assert_eq!(seq, 1);
    assert_events(
        &env,
        &contract_id,
        &[TokenIssued {
            lease_id,
            seq: 1,
            kind: TokenKind::Days,
            value: 7,
            count: 2,
            token: 16_609_796,
        }
        .to_xdr(&env, &contract_id)],
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.token_days, 7);
    assert_eq!(lease.paid_days, 7);
    assert_eq!(lease.last_token_count, 2);
    assert_eq!(lease.token_seq, 1);
    assert_eq!(lease.status, Status::Active);
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);

    let record = TokenRecord {
        lease_id,
        seq: 1,
        kind: TokenKind::Days,
        value: 7,
        count: 2,
        token: 16_609_796,
        issued_at: 1_700_000_300,
    };
    assert_eq!(client.get_token(&lease_id, &1), record);
    assert_eq!(client.list_tokens(&lease_id), vec![&env, record.clone()]);
    assert_eq!(
        client.try_get_token(&lease_id, &2),
        Err(Ok(Error::LeaseNotFound))
    );
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn issue_days_token_validates_range_parity_count_and_token_value() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);

    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &0, &2, &1),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &996, &2, &1),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &998, &2, &1),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Days,
            &1,
            &2,
            &(MAX_TOKEN_VALUE + 1)
        ),
        Err(Ok(Error::InvalidToken))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &1, &1),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &3, &1),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &995, &2, &1),
        Err(Ok(Error::CreditExceeded))
    );

    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.token_days, 0);
    assert_eq!(lease.token_seq, 0);
    assert_eq!(lease.last_token_count, 0);
    assert!(client.list_tokens(&lease_id).is_empty());

    let seq = client.issue_token(
        &operator,
        &lease_id,
        &TokenKind::Days,
        &1,
        &2,
        &MAX_TOKEN_VALUE,
    );
    assert_eq!(seq, 1);
    let token = client.get_token(&lease_id, &1);
    assert_eq!(token.value, 1);
    assert_eq!(token.count, 2);
    assert_eq!(token.token, MAX_TOKEN_VALUE);
}

#[test]
fn issue_days_token_rejects_credit_exceeded_without_state_change() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &2, &1),
        Err(Ok(Error::CreditExceeded))
    );
    client.pay(&customer, &lease_id, &7);
    let seq = client.issue_token(&operator, &lease_id, &TokenKind::Days, &3, &2, &11);
    assert_eq!(seq, 1);

    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &5, &4, &22),
        Err(Ok(Error::CreditExceeded))
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.token_days, 3);
    assert_eq!(lease.token_seq, 1);
    assert_eq!(lease.last_token_count, 2);
    assert_eq!(client.list_tokens(&lease_id).len(), 1);

    let seq2 = client.issue_token(&operator, &lease_id, &TokenKind::Days, &4, &4, &33);
    assert_eq!(seq2, 2);
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.token_days, 7);
    assert_eq!(lease.token_seq, 2);
    assert_eq!(lease.last_token_count, 4);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn issue_ownership_token_requires_full_payment_and_days_zero() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);

    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &0,
            &1,
            &452_612_787
        ),
        Err(Ok(Error::NotFullyPaid))
    );
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &1,
            &1,
            &452_612_787
        ),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(client.get_lease(&lease_id).status, Status::Active);
    assert!(client.list_tokens(&lease_id).is_empty());

    client.pay(&customer, &lease_id, &7);
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &1,
            &1,
            &452_612_787
        ),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &0,
            &2,
            &452_612_787
        ),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &0,
            &3,
            &452_612_787
        ),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &0,
            &1,
            &(MAX_TOKEN_VALUE + 1)
        ),
        Err(Ok(Error::InvalidToken))
    );
    assert_eq!(client.get_lease(&lease_id).status, Status::Active);
    assert!(client.list_tokens(&lease_id).is_empty());

    let seq = client.issue_token(
        &operator,
        &lease_id,
        &TokenKind::Ownership,
        &0,
        &1,
        &452_612_787,
    );
    assert_eq!(seq, 1);
    assert_events(
        &env,
        &contract_id,
        &[
            TokenIssued {
                lease_id,
                seq: 1,
                kind: TokenKind::Ownership,
                value: OWNERSHIP_VALUE,
                count: 1,
                token: 452_612_787,
            }
            .to_xdr(&env, &contract_id),
            LeaseOwned {
                lease_id,
                seq: 1,
                count: 1,
                token: 452_612_787,
            }
            .to_xdr(&env, &contract_id),
        ],
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.status, Status::Owned);
    assert_eq!(lease.token_days, 0);
    assert_eq!(lease.token_seq, 1);
    assert_eq!(lease.last_token_count, 1);
    let record = client.get_token(&lease_id, &1);
    assert_eq!(record.kind, TokenKind::Ownership);
    assert_eq!(record.value, OWNERSHIP_VALUE);
    assert_eq!(record.count, 1);
    assert_eq!(record.token, 452_612_787);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn issue_ownership_token_marks_lease_owned_and_blocks_later_actions() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);
    client.pay(&customer, &lease_id, &7);
    client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &16_609_796);
    client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &4, &490_583_792);
    let seq = client.issue_token(
        &operator,
        &lease_id,
        &TokenKind::Ownership,
        &0,
        &5,
        &129_635_787,
    );
    assert_eq!(seq, 3);
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.status, Status::Owned);
    assert_eq!(lease.token_days, 14);
    assert_eq!(lease.paid_days, 14);
    assert_eq!(lease.total_days, 14);
    assert_eq!(lease.last_token_count, 5);
    assert_eq!(lease.token_seq, 3);

    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Ownership, &0, &7, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &6, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_pay(&customer, &lease_id, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_cancel_lease(&operator, &lease_id),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn issue_token_requires_operator_auth_and_equality() {
    let env = Env::default();
    let (owner, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let attacker = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);

    assert_eq!(
        client.try_issue_token(&attacker, &lease_id, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::NotOperator))
    );
    assert_eq!(
        client.try_issue_token(&customer, &lease_id, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::NotOperator))
    );
    assert_eq!(
        client.try_issue_token(&owner, &lease_id, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::NotOperator))
    );
    assert_eq!(client.get_lease(&lease_id).token_days, 0);
    assert!(client.list_tokens(&lease_id).is_empty());

    env.mock_auths(&[]);
    let no_auth = client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &1);
    assert!(no_auth.is_err());
    assert_eq!(client.get_lease(&lease_id).token_days, 0);
    assert!(client.list_tokens(&lease_id).is_empty());
}

#[test]
fn issue_token_rejects_paused_and_inactive_leases() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);

    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);
    client.set_paused(&true);
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::Paused))
    );
    client.set_paused(&false);

    let cancelled_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.cancel_lease(&operator, &cancelled_lease);
    assert_eq!(
        client.try_issue_token(&operator, &cancelled_lease, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_issue_token(&operator, &999, &TokenKind::Days, &7, &2, &1),
        Err(Ok(Error::LeaseNotFound))
    );
}

#[test]
fn counter_sequences_from_start_0_1_2() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 1_000_000_000);

    // Start 0: days count 2, days count 4 (+2), ownership count 5 (+1).
    let leve0 = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &leve0, &7);
    client.pay(&customer, &leve0, &7);
    assert_eq!(
        client.issue_token(&operator, &leve0, &TokenKind::Days, &7, &2, &10),
        1
    );
    assert_eq!(
        client.issue_token(&operator, &leve0, &TokenKind::Days, &7, &4, &20),
        2
    );
    assert_eq!(
        client.issue_token(&operator, &leve0, &TokenKind::Ownership, &0, &5, &30),
        3
    );
    assert_eq!(client.get_lease(&leve0).status, Status::Owned);

    // Start 1: days count 2 (+1), days count 4 (+2), ownership count 5 (+1).
    let lease1 = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 1);
    client.pay(&customer, &lease1, &7);
    client.pay(&customer, &lease1, &7);
    assert_eq!(
        client.issue_token(&operator, &lease1, &TokenKind::Days, &3, &2, &11),
        1
    );
    assert_eq!(
        client.issue_token(&operator, &lease1, &TokenKind::Days, &3, &4, &21),
        2
    );
    assert_eq!(
        client.issue_token(&operator, &lease1, &TokenKind::Ownership, &0, &5, &31),
        3
    );
    assert_eq!(client.get_lease(&lease1).last_token_count, 5);

    // Start 1, ownership first: odd count 3 (+2).
    let lease1_owned = create_lease(&env, &client, &operator, &customer, 5_000_000, 1, 1);
    client.pay(&customer, &lease1_owned, &1);
    assert_eq!(
        client.issue_token(&operator, &lease1_owned, &TokenKind::Ownership, &0, &3, &32),
        1
    );

    // Start 2: days count 4 (+2), ownership count 5 (+1).
    let lease2 = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 2);
    client.pay(&customer, &lease2, &7);
    client.pay(&customer, &lease2, &7);
    assert_eq!(
        client.try_issue_token(&operator, &lease2, &TokenKind::Days, &7, &3, &12),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.issue_token(&operator, &lease2, &TokenKind::Days, &7, &4, &22),
        1
    );
    assert_eq!(
        client.issue_token(&operator, &lease2, &TokenKind::Ownership, &0, &5, &32),
        2
    );
    assert_eq!(client.get_lease(&lease2).status, Status::Owned);

    // Start 2, ownership first: odd count 3 (+1).
    let lease2_owned = create_lease(&env, &client, &operator, &customer, 5_000_000, 1, 2);
    client.pay(&customer, &lease2_owned, &1);
    assert_eq!(
        client.issue_token(&operator, &lease2_owned, &TokenKind::Ownership, &0, &3, &33),
        1
    );

    // Start 1, days with +1 even is valid; days with odd count is not.
    let lease_start_1_check = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 1);
    client.pay(&customer, &lease_start_1_check, &7);
    assert_eq!(
        client.try_issue_token(
            &operator,
            &lease_start_1_check,
            &TokenKind::Days,
            &1,
            &3,
            &13
        ),
        Err(Ok(Error::InvalidTokenCount))
    );
}

#[test]
fn issue_sync_token_fixes_count_without_changing_credit() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);
    client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &16_609_796);
    env.ledger().with_mut(|li| li.timestamp = 1_700_000_400);

    let seq = client.issue_token(&operator, &lease_id, &TokenKind::Sync, &0, &3, &74_712_788);
    assert_eq!(seq, 2);
    assert_events(
        &env,
        &contract_id,
        &[TokenIssued {
            lease_id,
            seq: 2,
            kind: TokenKind::Sync,
            value: SYNC_VALUE,
            count: 3,
            token: 74_712_788,
        }
        .to_xdr(&env, &contract_id)],
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.status, Status::Active);
    assert_eq!(lease.paid_days, 7);
    assert_eq!(lease.token_days, 7);
    assert_eq!(lease.last_token_count, 3);
    assert_eq!(lease.token_seq, 2);
    let record = client.get_token(&lease_id, &2);
    assert_eq!(record.kind, TokenKind::Sync);
    assert_eq!(record.value, SYNC_VALUE);
    assert_eq!(record.count, 3);
    assert_eq!(record.issued_at, 1_700_000_400);
}

#[test]
fn issue_sync_token_requires_zero_days_and_odd_next_count() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &7);

    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Sync, &1, &1, &74_712_788),
        Err(Ok(Error::InvalidDays))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Sync, &0, &2, &74_712_788),
        Err(Ok(Error::InvalidTokenCount))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Sync, &0, &3, &74_712_788),
        Err(Ok(Error::InvalidTokenCount))
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.token_seq, 0);
    assert_eq!(lease.last_token_count, 0);
    assert!(client.list_tokens(&lease_id).is_empty());
}

#[test]
fn cancel_lease_rules_and_auth() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let attacker = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);

    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    assert_eq!(
        client.try_cancel_lease(&attacker, &lease_id),
        Err(Ok(Error::NotOperator))
    );
    client.cancel_lease(&operator, &lease_id);
    assert_events(
        &env,
        &contract_id,
        &[LeaseCancelled { lease_id }.to_xdr(&env, &contract_id)],
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.status, Status::Cancelled);
    assert_eq!(lease.paid_days, 0);
    assert_eq!(
        client.try_cancel_lease(&operator, &lease_id),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_pay(&customer, &lease_id, &1),
        Err(Ok(Error::LeaseNotActive))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &2, &1),
        Err(Ok(Error::LeaseNotActive))
    );

    let paid_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &paid_lease, &1);
    assert_eq!(
        client.try_cancel_lease(&operator, &paid_lease),
        Err(Ok(Error::LeaseHasPayments))
    );
    assert_eq!(
        client.try_cancel_lease(&operator, &999),
        Err(Ok(Error::LeaseNotFound))
    );

    env.mock_auths(&[]);
    let no_auth = client.try_cancel_lease(&operator, &paid_lease);
    assert!(no_auth.is_err());
    assert_eq!(client.get_lease(&paid_lease).status, Status::Active);
}

#[test]
fn cancel_lease_allowed_while_paused() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);

    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.pay(&customer, &lease_id, &1);
    let unpaid_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    client.set_paused(&true);
    assert_eq!(
        client.try_cancel_lease(&operator, &lease_id),
        Err(Ok(Error::LeaseHasPayments))
    );
    client.cancel_lease(&operator, &unpaid_lease);
    assert_eq!(client.get_lease(&unpaid_lease).status, Status::Cancelled);
    assert!(client.get_config().paused);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn pause_blocks_writes_but_not_cancel_or_views_and_requires_owner_auth() {
    let env = Env::default();
    let (owner, usdc, contract_id) = setup_unmocked(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let unauthorized = client.try_set_paused(&true);
    assert!(unauthorized.is_err());
    assert!(!client.get_config().paused);
    let _ = (owner, usdc);

    let env = Env::default();
    let (owner, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    client.set_paused(&true);
    assert_events(
        &env,
        &contract_id,
        &[PausedChanged { paused: true }.to_xdr(&env, &contract_id)],
    );
    assert!(client.get_config().paused);
    assert_eq!(client.lease_count(), 1);
    assert_eq!(
        client.try_create_lease(
            &operator,
            &customer,
            &device_hash(&env),
            &5_000_000,
            &14,
            &0
        ),
        Err(Ok(Error::Paused))
    );
    assert_eq!(client.lease_count(), 1);
    assert_eq!(
        client.try_pay(&customer, &lease_id, &1),
        Err(Ok(Error::Paused))
    );
    assert_eq!(
        client.try_issue_token(&operator, &lease_id, &TokenKind::Days, &1, &2, &1),
        Err(Ok(Error::Paused))
    );
    assert_eq!(
        client.get_config(),
        Config {
            owner,
            usdc,
            paused: true,
        }
    );
    assert_eq!(client.get_lease(&lease_id).status, Status::Active);

    client.cancel_lease(&operator, &lease_id);
    assert_eq!(client.get_lease(&lease_id).status, Status::Cancelled);

    client.set_paused(&false);
    assert!(!client.get_config().paused);
    let new_lease = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    assert_eq!(new_lease, 2);
}

#[test]
fn owner_cannot_pay_issue_or_cancel_other_leases() {
    let env = Env::default();
    let (owner, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    assert_eq!(
        client.try_pay(&owner, &lease_id, &1),
        Err(Ok(Error::NotCustomer))
    );
    assert_eq!(
        client.try_issue_token(&owner, &lease_id, &TokenKind::Days, &1, &2, &1),
        Err(Ok(Error::NotOperator))
    );
    assert_eq!(
        client.try_cancel_lease(&owner, &lease_id),
        Err(Ok(Error::NotOperator))
    );
    assert_eq!(client.get_lease(&lease_id).paid_days, 0);
    assert_eq!(client.get_lease(&lease_id).token_seq, 0);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
}

#[test]
fn demo_flow_invariant_and_zero_contract_balance() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 500_000_000); // 50 USDC
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    let amount = client.pay(&customer, &lease_id, &7);
    assert_eq!(amount, 35_000_000);
    let lease = client.get_lease(&lease_id);
    assert_eq!((lease.paid_days, lease.token_days), (7, 0));
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    assert_eq!(
        client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &16_609_796),
        1
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!((lease.paid_days, lease.token_days), (7, 7));
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    let amount = client.pay(&customer, &lease_id, &7);
    assert_eq!(amount, 35_000_000);
    assert_eq!(
        client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &4, &490_583_792),
        2
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(
        (lease.paid_days, lease.token_days, lease.total_days),
        (14, 14, 14)
    );
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);

    assert_eq!(
        client.issue_token(
            &operator,
            &lease_id,
            &TokenKind::Ownership,
            &0,
            &5,
            &129_635_787
        ),
        3
    );
    let lease = client.get_lease(&lease_id);
    assert_eq!(lease.status, Status::Owned);
    assert_eq!(lease.last_token_count, 5);
    assert_eq!(lease.token_seq, 3);
    assert!(lease.token_days <= lease.paid_days && lease.paid_days <= lease.total_days);
    assert_eq!(usdc_balance(&env, &usdc, &contract_id), 0);
    assert_eq!(usdc_balance(&env, &usdc, &customer), 430_000_000);
    assert_eq!(usdc_balance(&env, &usdc, &operator), 70_000_000);
    let tokens = client.list_tokens(&lease_id);
    assert_eq!(tokens.len(), 3);
    assert_eq!(tokens.get(0).unwrap().value, 7);
    assert_eq!(tokens.get(1).unwrap().value, 7);
    assert_eq!(tokens.get(2).unwrap().value, 998);
    assert_eq!(tokens.get(2).unwrap().kind, TokenKind::Ownership);
}

#[test]
fn views_return_not_found_for_unknown_lease_and_empty_lists() {
    let env = Env::default();
    let (_, _, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);

    assert_eq!(client.try_get_lease(&42), Err(Ok(Error::LeaseNotFound)));
    assert_eq!(client.try_get_token(&42, &1), Err(Ok(Error::LeaseNotFound)));
    assert_eq!(client.try_list_tokens(&42), Err(Ok(Error::LeaseNotFound)));
    assert_eq!(
        client.try_pay(&customer, &42, &1),
        Err(Ok(Error::LeaseNotFound))
    );
    assert_eq!(
        client.try_issue_token(&operator, &42, &TokenKind::Days, &1, &2, &1),
        Err(Ok(Error::LeaseNotFound))
    );
    assert_eq!(
        client.try_cancel_lease(&operator, &42),
        Err(Ok(Error::LeaseNotFound))
    );
    assert_eq!(
        client.list_operator_leases(&operator),
        Vec::<u64>::new(&env)
    );
    assert_eq!(
        client.list_customer_leases(&customer),
        Vec::<u64>::new(&env)
    );
    assert_eq!(client.lease_count(), 0);
}

#[test]
fn ttl_extends_on_writes() {
    let env = Env::default();
    let (_, usdc, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    mint(&env, &usdc, &customer, 100_000_000);
    let lease_id = create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);

    let lease_key = DataKey::Lease(lease_id);
    let ttl_after_create = env.as_contract(&contract_id, || {
        env.storage().persistent().get_ttl(&lease_key)
    });
    assert_eq!(ttl_after_create, TTL_EXTEND_TO);

    client.pay(&customer, &lease_id, &7);
    let ttl_after_pay = env.as_contract(&contract_id, || {
        env.storage().persistent().get_ttl(&lease_key)
    });
    assert_eq!(ttl_after_pay, TTL_EXTEND_TO);

    client.issue_token(&operator, &lease_id, &TokenKind::Days, &7, &2, &16_609_796);
    let token_key = DataKey::Token(lease_id, 1);
    let ttl_after_issue = env.as_contract(&contract_id, || {
        env.storage().persistent().get_ttl(&token_key)
    });
    assert_eq!(ttl_after_issue, TTL_EXTEND_TO);
    let ttl_lease_after_issue = env.as_contract(&contract_id, || {
        env.storage().persistent().get_ttl(&lease_key)
    });
    assert_eq!(ttl_lease_after_issue, TTL_EXTEND_TO);
}

#[test]
fn rules_helpers_validate_bounds_parity_and_overflow() {
    assert!(is_valid_price(1));
    assert!(is_valid_price(MAX_PRICE_PER_DAY7));
    assert!(!is_valid_price(0));
    assert!(!is_valid_price(MAX_PRICE_PER_DAY7 + 1));
    assert!(is_valid_total_days(1));
    assert!(is_valid_total_days(365));
    assert!(!is_valid_total_days(0));
    assert!(!is_valid_total_days(366));
    assert!(is_valid_start_count(0));
    assert!(is_valid_start_count(MAX_START_COUNT));
    assert!(!is_valid_start_count(MAX_START_COUNT + 1));

    let env = Env::default();
    let zero_hash = BytesN::from_array(&env, &[0u8; 32]);
    assert!(!is_valid_device_hash(&zero_hash));
    let mut one_byte = [0u8; 32];
    one_byte[0] = 1;
    let nonzero_hash = BytesN::from_array(&env, &one_byte);
    assert!(is_valid_device_hash(&nonzero_hash));

    assert!(is_valid_next_count(0, 1));
    assert!(is_valid_next_count(0, 2));
    assert!(!is_valid_next_count(0, 3));
    assert!(is_valid_next_count(1, 2));
    assert!(is_valid_next_count(1, 3));
    assert!(!is_valid_next_count(1, 4));
    assert!(is_valid_next_count(u32::MAX - 1, u32::MAX));
    assert!(!is_valid_next_count(u32::MAX, 0));
    assert!(!is_valid_next_count(u32::MAX - 1, 0));

    assert!(is_valid_days_count(0));
    assert!(is_valid_days_count(2));
    assert!(!is_valid_days_count(1));
    assert!(is_valid_ownership_count(1));
    assert!(is_valid_ownership_count(5));
    assert!(!is_valid_ownership_count(2));
    assert!(is_valid_sync_count(1));
    assert!(!is_valid_sync_count(2));
    assert_eq!(SYNC_VALUE, 999);

    assert_eq!(payment_amount(5_000_000, 7), Ok(35_000_000));
    assert_eq!(payment_amount(i128::MAX, 2), Err(Error::MathOverflow));
    assert_eq!(payment_amount(1, MAX_DAYS_PER_PAYMENT), Ok(7));
    assert!(MAX_TOKEN_DAYS >= 1);
}

#[test]
fn create_lease_caps_index_vectors() {
    let env = Env::default();
    let (_, _, contract_id) = setup(&env);
    let client = MwangaLeaseClient::new(&env, &contract_id);
    let operator = Address::generate(&env);
    let customer = Address::generate(&env);
    let total = MAX_INDEX_ENTRIES + 2;
    for _ in 0..total {
        create_lease(&env, &client, &operator, &customer, 5_000_000, 14, 0);
    }
    assert_eq!(client.lease_count(), total as u64);
    assert_eq!(
        client.list_operator_leases(&operator).len(),
        MAX_INDEX_ENTRIES
    );
    assert_eq!(
        client.list_customer_leases(&customer).len(),
        MAX_INDEX_ENTRIES
    );
}
