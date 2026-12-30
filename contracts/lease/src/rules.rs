use soroban_sdk::BytesN;

use crate::errors::Error;

pub const MIN_PRICE_PER_DAY7: i128 = 1;
pub const MAX_PRICE_PER_DAY7: i128 = 100_000_000_000;
pub const MIN_TOTAL_DAYS: u32 = 1;
pub const MAX_TOTAL_DAYS: u32 = 365;
pub const MIN_DAYS_PER_PAYMENT: u32 = 1;
pub const MAX_DAYS_PER_PAYMENT: u32 = 7;
pub const MIN_TOKEN_DAYS: u32 = 1;
pub const MAX_TOKEN_DAYS: u32 = 995;
pub const OWNERSHIP_VALUE: u32 = 998;
pub const SYNC_VALUE: u32 = 999;
pub const MAX_TOKEN_VALUE: u32 = 999_999_999;
pub const MAX_START_COUNT: u32 = 1_000_000;
pub const MAX_INDEX_ENTRIES: u32 = 100;

// 30 days at the testnet close time of 5 seconds per ledger.
pub const TTL_THRESHOLD: u32 = 518_400;
pub const TTL_EXTEND_TO: u32 = 518_400;

pub fn is_valid_price(price_per_day7: i128) -> bool {
    (MIN_PRICE_PER_DAY7..=MAX_PRICE_PER_DAY7).contains(&price_per_day7)
}

pub fn is_valid_total_days(total_days: u32) -> bool {
    (MIN_TOTAL_DAYS..=MAX_TOTAL_DAYS).contains(&total_days)
}

pub fn is_valid_start_count(start_count: u32) -> bool {
    start_count <= MAX_START_COUNT
}

pub fn is_valid_device_hash(device_hash: &BytesN<32>) -> bool {
    device_hash.to_array().iter().any(|byte| *byte != 0)
}

pub fn is_valid_next_count(last_count: u32, count: u32) -> bool {
    if let Some(next) = last_count.checked_add(1) {
        if next == count {
            return true;
        }
    }
    if let Some(next) = last_count.checked_add(2) {
        if next == count {
            return true;
        }
    }
    false
}

pub fn is_valid_days_count(count: u32) -> bool {
    count.is_multiple_of(2)
}

pub fn is_valid_ownership_count(count: u32) -> bool {
    !count.is_multiple_of(2)
}

pub fn is_valid_sync_count(count: u32) -> bool {
    !count.is_multiple_of(2)
}

pub fn payment_amount(price_per_day7: i128, days: u32) -> Result<i128, Error> {
    price_per_day7
        .checked_mul(days as i128)
        .ok_or(Error::MathOverflow)
}
