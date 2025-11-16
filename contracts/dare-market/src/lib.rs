#![cfg_attr(not(feature = "std"), no_std, no_main)]

#[ink::contract]
mod dare_market {
    use ink::{prelude::string::String, storage::Mapping};

    #[derive(scale::Encode, scale::Decode, Clone, Debug, PartialEq, Eq)]
    #[cfg_attr(
        feature = "std",
        derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout)
    )]
    pub enum DareStatus {
        Open,
        ClosedPendingPayout,
        Resolved,
    }

    #[derive(scale::Encode, scale::Decode, Clone, Debug)]
    #[cfg_attr(
        feature = "std",
        derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout)
    )]
    pub struct Dare {
        pub creator: AccountId,
        pub description: String,
        pub evidence_link: String,
        pub creator_stake: Balance,
        pub believers_pool: Balance,
        pub doubters_pool: Balance,
        pub deadline: Timestamp,
        pub status: DareStatus,
        pub result: Option<bool>,
    }

    #[derive(scale::Encode, scale::Decode, Debug, PartialEq, Eq)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo))]
    pub enum DareError {
        DareNotFound,
        DeadlineInPast,
        DareClosed,
        NotOracle,
        BeforeDeadline,
        AlreadyClaimed,
        NothingToClaim,
        TransferFailed,
        InvalidStake,
        Overflow,
        ResultNotSet,
        ResultAlreadySet,
        Unimplemented,
    }

    pub type DareResult<T> = core::result::Result<T, DareError>;

    #[ink(storage)]
    pub struct DareMarket {
        next_dare_id: u64,
        oracle: AccountId,
        dares: Mapping<u64, Dare>,
        believer_stakes: Mapping<(u64, AccountId), Balance>,
        doubter_stakes: Mapping<(u64, AccountId), Balance>,
        claimed: Mapping<(u64, AccountId), bool>,
    }

    #[ink(event)]
    pub struct DareCreated {
        #[ink(topic)]
        pub dare_id: u64,
        #[ink(topic)]
        pub creator: AccountId,
        pub stake: Balance,
    }

    #[ink(event)]
    pub struct JoinedDare {
        #[ink(topic)]
        pub dare_id: u64,
        #[ink(topic)]
        pub account: AccountId,
        pub believers: bool,
        pub amount: Balance,
    }

    #[ink(event)]
    pub struct DareResultSet {
        #[ink(topic)]
        pub dare_id: u64,
        pub fulfilled: bool,
    }

    #[ink(event)]
    pub struct RewardClaimed {
        #[ink(topic)]
        pub dare_id: u64,
        #[ink(topic)]
        pub account: AccountId,
        pub amount: Balance,
    }

    impl DareMarket {
        #[ink(constructor)]
        pub fn new(oracle: AccountId) -> Self {
            Self {
                next_dare_id: 0,
                oracle,
                dares: Default::default(),
                believer_stakes: Default::default(),
                doubter_stakes: Default::default(),
                claimed: Default::default(),
            }
        }

        #[ink(message, payable)]
        pub fn create_dare(
            &mut self,
            description: String,
            evidence_link: String,
            deadline: Timestamp,
        ) -> DareResult<u64> {
            self.ensure_future_deadline(deadline)?;
            let stake = self.ensure_positive_value()?;
            let creator = self.env().caller();
            let dare_id = self.next_dare_id;

            let dare = Dare {
                creator,
                description,
                evidence_link,
                creator_stake: stake,
                believers_pool: 0,
                doubters_pool: 0,
                deadline,
                status: DareStatus::Open,
                result: None,
            };

            self.dares.insert(dare_id, &dare);
            self.next_dare_id = self
                .next_dare_id
                .checked_add(1)
                .ok_or(DareError::Overflow)?;

            self.env().emit_event(DareCreated {
                dare_id,
                creator,
                stake,
            });

            Ok(dare_id)
        }

        #[ink(message, payable)]
        pub fn join_believer(&mut self, dare_id: u64) -> DareResult<()> {
            let mut dare = self.load_dare(dare_id)?;
            self.ensure_betting_open(&dare)?;
            let amount = self.ensure_positive_value()?;
            let caller = self.env().caller();

            dare.believers_pool = Self::safe_add(dare.believers_pool, amount)?;

            let existing = self
                .believer_stakes
                .get((dare_id, caller))
                .unwrap_or_default();
            let updated = Self::safe_add(existing, amount)?;
            self.believer_stakes.insert((dare_id, caller), &updated);

            self.dares.insert(dare_id, &dare);

            self.env().emit_event(JoinedDare {
                dare_id,
                account: caller,
                believers: true,
                amount,
            });

            Ok(())
        }

        #[ink(message, payable)]
        pub fn join_doubter(&mut self, dare_id: u64) -> DareResult<()> {
            let mut dare = self.load_dare(dare_id)?;
            self.ensure_betting_open(&dare)?;
            let amount = self.ensure_positive_value()?;
            let caller = self.env().caller();

            dare.doubters_pool = Self::safe_add(dare.doubters_pool, amount)?;

            let existing = self
                .doubter_stakes
                .get((dare_id, caller))
                .unwrap_or_default();
            let updated = Self::safe_add(existing, amount)?;
            self.doubter_stakes.insert((dare_id, caller), &updated);

            self.dares.insert(dare_id, &dare);

            self.env().emit_event(JoinedDare {
                dare_id,
                account: caller,
                believers: false,
                amount,
            });

            Ok(())
        }

        #[ink(message)]
        pub fn set_result(&mut self, dare_id: u64, fulfilled: bool) -> DareResult<()> {
            self.ensure_oracle()?;
            let mut dare = self.load_dare(dare_id)?;
            if self.env().block_timestamp() < dare.deadline {
                return Err(DareError::BeforeDeadline);
            }
            if dare.result.is_some() {
                return Err(DareError::ResultAlreadySet);
            }

            dare.result = Some(fulfilled);
            dare.status = DareStatus::ClosedPendingPayout;
            self.dares.insert(dare_id, &dare);

            self.env().emit_event(DareResultSet { dare_id, fulfilled });
            Ok(())
        }

        #[ink(message)]
        pub fn claim_reward(&mut self, dare_id: u64) -> DareResult<()> {
            let caller = self.env().caller();
            if self.claimed.get((dare_id, caller)).unwrap_or(false) {
                return Err(DareError::AlreadyClaimed);
            }

            let mut dare = self.load_dare(dare_id)?;
            let result = dare.result.ok_or(DareError::ResultNotSet)?;
            let (stake, winners_pool) = self.claimable_stake(&dare, dare_id, caller, result)?;
            if stake == 0 || winners_pool == 0 {
                return Err(DareError::NothingToClaim);
            }
            let total_pot = Self::safe_add(
                dare.creator_stake,
                Self::safe_add(dare.believers_pool, dare.doubters_pool)?,
            )?;
            let payout = Self::safe_mul_div(total_pot, stake, winners_pool)?;
            if payout == 0 {
                return Err(DareError::NothingToClaim);
            }

            self.claimed.insert((dare_id, caller), &true);
            if dare.status == DareStatus::ClosedPendingPayout {
                dare.status = DareStatus::Resolved;
                self.dares.insert(dare_id, &dare);
            }

            self.env()
                .transfer(caller, payout)
                .map_err(|_| DareError::TransferFailed)?;
            self.env().emit_event(RewardClaimed {
                dare_id,
                account: caller,
                amount: payout,
            });
            Ok(())
        }

        #[ink(message)]
        pub fn get_dare(&self, dare_id: u64) -> Option<Dare> {
            self.dares.get(dare_id)
        }

        #[ink(message)]
        pub fn get_user_stake(&self, dare_id: u64, account: AccountId) -> (Balance, Balance) {
            let believer = self
                .believer_stakes
                .get((dare_id, account))
                .unwrap_or_default();
            let doubter = self
                .doubter_stakes
                .get((dare_id, account))
                .unwrap_or_default();
            (believer, doubter)
        }

        #[ink(message)]
        pub fn get_next_dare_id(&self) -> u64 {
            self.next_dare_id
        }

        #[ink(message)]
        pub fn get_oracle(&self) -> AccountId {
            self.oracle
        }

        fn ensure_future_deadline(&self, deadline: Timestamp) -> DareResult<()> {
            if deadline <= self.env().block_timestamp() {
                return Err(DareError::DeadlineInPast);
            }
            Ok(())
        }

        fn ensure_betting_open(&self, dare: &Dare) -> DareResult<()> {
            if dare.status != DareStatus::Open {
                return Err(DareError::DareClosed);
            }
            if self.env().block_timestamp() >= dare.deadline {
                return Err(DareError::DareClosed);
            }
            Ok(())
        }

        fn ensure_positive_value(&self) -> DareResult<Balance> {
            let amount = self.env().transferred_value();
            if amount == 0 {
                return Err(DareError::InvalidStake);
            }
            Ok(amount)
        }

        fn ensure_oracle(&self) -> DareResult<()> {
            if self.env().caller() != self.oracle {
                return Err(DareError::NotOracle);
            }
            Ok(())
        }

        fn load_dare(&self, dare_id: u64) -> DareResult<Dare> {
            self.dares.get(dare_id).ok_or(DareError::DareNotFound)
        }

        fn claimable_stake(
            &self,
            dare: &Dare,
            dare_id: u64,
            account: AccountId,
            fulfilled: bool,
        ) -> DareResult<(Balance, Balance)> {
            if fulfilled {
                let believer = self
                    .believer_stakes
                    .get((dare_id, account))
                    .unwrap_or_default();
                let creator_stake = if account == dare.creator {
                    dare.creator_stake
                } else {
                    0
                };
                let stake = Self::safe_add(believer, creator_stake)?;
                let winners_pool = Self::safe_add(dare.creator_stake, dare.believers_pool)?;
                Ok((stake, winners_pool))
            } else {
                let stake = self
                    .doubter_stakes
                    .get((dare_id, account))
                    .unwrap_or_default();
                Ok((stake, dare.doubters_pool))
            }
        }

        fn safe_add(lhs: Balance, rhs: Balance) -> DareResult<Balance> {
            lhs.checked_add(rhs).ok_or(DareError::Overflow)
        }

        fn safe_mul_div(lhs: Balance, rhs: Balance, divisor: Balance) -> DareResult<Balance> {
            if divisor == 0 {
                return Err(DareError::NothingToClaim);
            }
            let product = lhs.checked_mul(rhs).ok_or(DareError::Overflow)?;
            product.checked_div(divisor).ok_or(DareError::Overflow)
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use ink::env::{self, test, DefaultEnvironment};

        const CREATOR_STAKE: Balance = 1_000;
        const MIN_BALANCE: Balance = 1_000_000;

        fn default_oracle() -> AccountId {
            AccountId::from([0u8; 32])
        }

        fn default_accounts() -> test::DefaultAccounts<DefaultEnvironment> {
            test::default_accounts::<DefaultEnvironment>()
        }

        fn set_account_funds(account: AccountId, amount: Balance) {
            test::set_account_balance::<DefaultEnvironment>(account, MIN_BALANCE + amount);
        }

        fn effective_balance(account: AccountId) -> Balance {
            test::get_account_balance::<DefaultEnvironment>(account)
                .expect("balance available")
                .saturating_sub(MIN_BALANCE)
        }

        fn create_sample_dare(contract: &mut DareMarket, creator: AccountId) -> u64 {
            test::set_caller::<DefaultEnvironment>(creator);
            test::set_value_transferred::<DefaultEnvironment>(CREATOR_STAKE);
            let deadline: Timestamp = 1_000;
            contract
                .create_dare("Swim the canal".into(), "ipfs://evidence".into(), deadline)
                .expect("can create dare")
        }

        #[ink::test]
        fn constructor_initializes_state() {
            let contract = DareMarket::new(default_oracle());
            assert_eq!(contract.get_next_dare_id(), 0);
            assert_eq!(contract.get_oracle(), default_oracle());
        }

        #[ink::test]
        fn create_dare_persists_data() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            test::set_caller::<DefaultEnvironment>(accounts.alice);
            test::set_value_transferred::<DefaultEnvironment>(CREATOR_STAKE);
            let deadline: Timestamp = 5_000;

            let dare_id = contract
                .create_dare(
                    "Climb the tower".into(),
                    "https://evidence".into(),
                    deadline,
                )
                .expect("can create dare");

            let stored = contract.get_dare(dare_id).expect("dare stored");
            assert_eq!(stored.creator, accounts.alice);
            assert_eq!(stored.creator_stake, CREATOR_STAKE);
            assert_eq!(stored.deadline, deadline);
            assert_eq!(stored.believers_pool, 0);
            assert_eq!(stored.doubters_pool, 0);
            assert_eq!(contract.get_next_dare_id(), 1);
        }

        #[ink::test]
        fn join_believer_updates_pool_and_mapping() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            let dare_id = create_sample_dare(&mut contract, accounts.alice);

            test::set_caller::<DefaultEnvironment>(accounts.bob);
            test::set_value_transferred::<DefaultEnvironment>(250);
            contract
                .join_believer(dare_id)
                .expect("bob can join as believer");

            let stored = contract.get_dare(dare_id).expect("dare stored");
            assert_eq!(stored.believers_pool, 250);

            let (believer_stake, doubter_stake) = contract.get_user_stake(dare_id, accounts.bob);
            assert_eq!(believer_stake, 250);
            assert_eq!(doubter_stake, 0);
        }

        #[ink::test]
        fn join_doubter_updates_pool_and_mapping() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            let dare_id = create_sample_dare(&mut contract, accounts.alice);

            test::set_caller::<DefaultEnvironment>(accounts.charlie);
            test::set_value_transferred::<DefaultEnvironment>(300);
            contract
                .join_doubter(dare_id)
                .expect("charlie can join as doubter");

            let stored = contract.get_dare(dare_id).expect("dare stored");
            assert_eq!(stored.doubters_pool, 300);

            let (believer_stake, doubter_stake) =
                contract.get_user_stake(dare_id, accounts.charlie);
            assert_eq!(believer_stake, 0);
            assert_eq!(doubter_stake, 300);
        }

        #[ink::test]
        fn set_result_enforces_oracle_and_deadline() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            let dare_id = create_sample_dare(&mut contract, accounts.alice);

            test::set_block_timestamp::<DefaultEnvironment>(500);
            test::set_caller::<DefaultEnvironment>(accounts.bob);
            assert_eq!(
                contract.set_result(dare_id, true),
                Err(DareError::NotOracle)
            );

            test::set_caller::<DefaultEnvironment>(default_oracle());
            assert_eq!(
                contract.set_result(dare_id, true),
                Err(DareError::BeforeDeadline)
            );

            test::set_block_timestamp::<DefaultEnvironment>(2_000);
            contract
                .set_result(dare_id, true)
                .expect("oracle can finalize after deadline");
            let stored = contract.get_dare(dare_id).expect("dare stored");
            assert_eq!(stored.status, DareStatus::ClosedPendingPayout);
            assert_eq!(stored.result, Some(true));

            assert_eq!(
                contract.set_result(dare_id, false),
                Err(DareError::ResultAlreadySet)
            );
        }

        #[ink::test]
        fn claim_reward_distributes_to_success_side() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            let dare_id = create_sample_dare(&mut contract, accounts.alice);

            test::set_caller::<DefaultEnvironment>(accounts.bob);
            test::set_value_transferred::<DefaultEnvironment>(250);
            contract
                .join_believer(dare_id)
                .expect("bob joins believers");

            test::set_caller::<DefaultEnvironment>(accounts.charlie);
            test::set_value_transferred::<DefaultEnvironment>(500);
            contract
                .join_doubter(dare_id)
                .expect("charlie joins doubters");

            test::set_block_timestamp::<DefaultEnvironment>(2_000);
            test::set_caller::<DefaultEnvironment>(default_oracle());
            contract
                .set_result(dare_id, true)
                .expect("oracle finalizes success");

            let contract_account = env::account_id::<DefaultEnvironment>();
            let total_pot = CREATOR_STAKE + 250 + 500;
            set_account_funds(contract_account, total_pot);
            set_account_funds(accounts.alice, 0);
            set_account_funds(accounts.bob, 0);

            test::set_caller::<DefaultEnvironment>(accounts.alice);
            contract.claim_reward(dare_id).expect("creator can claim");
            let alice_balance = effective_balance(accounts.alice);
            assert_eq!(alice_balance, 1_400);
            assert_eq!(
                contract.claim_reward(dare_id),
                Err(DareError::AlreadyClaimed)
            );

            test::set_caller::<DefaultEnvironment>(accounts.bob);
            contract.claim_reward(dare_id).expect("believer can claim");
            let bob_balance = effective_balance(accounts.bob);
            assert_eq!(bob_balance, 350);

            test::set_caller::<DefaultEnvironment>(accounts.charlie);
            assert_eq!(
                contract.claim_reward(dare_id),
                Err(DareError::NothingToClaim)
            );
        }

        #[ink::test]
        fn claim_reward_distributes_to_failure_side() {
            let mut contract = DareMarket::new(default_oracle());
            let accounts = default_accounts();
            let dare_id = create_sample_dare(&mut contract, accounts.alice);

            test::set_caller::<DefaultEnvironment>(accounts.bob);
            test::set_value_transferred::<DefaultEnvironment>(400);
            contract
                .join_believer(dare_id)
                .expect("bob joins believers");

            test::set_caller::<DefaultEnvironment>(accounts.charlie);
            test::set_value_transferred::<DefaultEnvironment>(600);
            contract
                .join_doubter(dare_id)
                .expect("charlie joins doubters");

            test::set_block_timestamp::<DefaultEnvironment>(2_000);
            test::set_caller::<DefaultEnvironment>(default_oracle());
            contract
                .set_result(dare_id, false)
                .expect("oracle finalizes failure");

            let contract_account = env::account_id::<DefaultEnvironment>();
            let total_pot = CREATOR_STAKE + 400 + 600;
            set_account_funds(contract_account, total_pot);
            set_account_funds(accounts.charlie, 0);

            test::set_caller::<DefaultEnvironment>(accounts.charlie);
            contract.claim_reward(dare_id).expect("doubter wins pot");
            let charlie_balance = effective_balance(accounts.charlie);
            assert_eq!(charlie_balance, total_pot);

            test::set_caller::<DefaultEnvironment>(accounts.bob);
            assert_eq!(
                contract.claim_reward(dare_id),
                Err(DareError::NothingToClaim)
            );
        }
    }
}
