use soroban_sdk::{contractevent, Address, BytesN};

use crate::types::TokenKind;

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LeaseCreated {
    pub lease_id: u64,
    pub operator: Address,
    pub customer: Address,
    pub device_hash: BytesN<32>,
    pub price_per_day7: i128,
    pub total_days: u32,
    pub start_count: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PaymentRecorded {
    pub lease_id: u64,
    pub customer: Address,
    pub days: u32,
    pub amount7: i128,
    pub paid_days: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenIssued {
    pub lease_id: u64,
    pub seq: u32,
    pub kind: TokenKind,
    pub value: u32,
    pub count: u32,
    pub token: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LeaseOwned {
    pub lease_id: u64,
    pub seq: u32,
    pub count: u32,
    pub token: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LeaseCancelled {
    pub lease_id: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PausedChanged {
    pub paused: bool,
}
