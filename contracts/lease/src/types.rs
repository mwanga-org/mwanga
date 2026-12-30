use soroban_sdk::{contracttype, Address, BytesN};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Config,
    NextLeaseId,
    Lease(u64),
    Token(u64, u32),
    OperatorLeases(Address),
    CustomerLeases(Address),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub owner: Address,
    pub usdc: Address,
    pub paused: bool,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Active,
    Owned,
    Cancelled,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum TokenKind {
    Days,
    Ownership,
    Sync,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Lease {
    pub id: u64,
    pub operator: Address,
    pub customer: Address,
    pub device_hash: BytesN<32>,
    pub price_per_day7: i128,
    pub total_days: u32,
    pub paid_days: u32,
    pub token_days: u32,
    pub start_count: u32,
    pub last_token_count: u32,
    pub token_seq: u32,
    pub status: Status,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenRecord {
    pub lease_id: u64,
    pub seq: u32,
    pub kind: TokenKind,
    pub value: u32,
    pub count: u32,
    pub token: u32,
    pub issued_at: u64,
}
