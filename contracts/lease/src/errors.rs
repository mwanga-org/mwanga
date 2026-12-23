use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotOwner = 1,
    NotOperator = 2,
    NotCustomer = 3,
    Paused = 4,
    LeaseNotFound = 5,
    LeaseNotActive = 6,
    LeaseHasPayments = 7,
    InvalidDays = 8,
    ExceedsLease = 9,
    InvalidTotalDays = 10,
    InvalidPrice = 11,
    InvalidStartCount = 12,
    InvalidDevice = 13,
    CreditExceeded = 14,
    InvalidTokenCount = 15,
    InvalidToken = 16,
    NotFullyPaid = 17,
    MathOverflow = 18,
}
