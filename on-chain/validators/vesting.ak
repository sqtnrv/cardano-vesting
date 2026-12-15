use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use aiken/interval.{Interval}
use cardano/transaction.{OutputReference, Transaction}

// Token vesting: assets are locked at this script address with a datum that
// names an owner, a beneficiary and a release time. Until the release time
// only the owner can take the funds back (cancel). From the release time on,
// only the beneficiary can claim them.

/// Datum stored with the locked UTxO.
pub type VestingDatum {
  /// Can cancel the vesting before `release_time`.
  owner: VerificationKeyHash,
  /// Can claim the funds from `release_time` on.
  beneficiary: VerificationKeyHash,
  /// POSIX time in milliseconds.
  release_time: Int,
}

pub type VestingAction {
  Claim
  Cancel
}

validator vesting {
  spend(
    datum: Option<VestingDatum>,
    redeemer: VestingAction,
    _own_ref: OutputReference,
    tx: Transaction,
  ) {
    expect Some(d) = datum
    when redeemer is {
      // The whole validity range must start at or after the release time,
      // so the transaction can only be valid once the funds are released.
      Claim ->
        list.has(tx.extra_signatories, d.beneficiary) && interval.is_entirely_after(
          tx.validity_range,
          d.release_time - 1,
        )
      // The whole validity range must end before the release time.
      Cancel ->
        list.has(tx.extra_signatories, d.owner) && interval.is_entirely_before(
          tx.validity_range,
          d.release_time,
        )
    }
  }

  else(_) {
    fail
  }
}

// --------------------------------- TESTS --------------------------------------

const owner = #"aa000000000000000000000000000000000000000000000000000000"

const beneficiary = #"bb000000000000000000000000000000000000000000000000000000"

const stranger = #"cc000000000000000000000000000000000000000000000000000000"

const release = 1_800_000_000_000

fn datum() -> Option<VestingDatum> {
  Some(VestingDatum { owner, beneficiary, release_time: release })
}

fn ref() -> OutputReference {
  OutputReference { transaction_id: #"00", output_index: 0 }
}

fn tx_with(signer: VerificationKeyHash, range: Interval) -> Transaction {
  Transaction {
    ..transaction.placeholder,
    extra_signatories: [signer],
    validity_range: range,
  }
}

test success_claim_after_release() {
  vesting.spend(
    datum(),
    Claim,
    ref(),
    tx_with(beneficiary, interval.after(release)),
  )
}

test success_claim_well_after_release() {
  vesting.spend(
    datum(),
    Claim,
    ref(),
    tx_with(beneficiary, interval.between(release + 1000, release + 5000)),
  )
}

test fail_claim_too_early() fail {
  vesting.spend(
    datum(),
    Claim,
    ref(),
    tx_with(beneficiary, interval.after(release - 1000)),
  )
}

test fail_claim_unbounded_range() fail {
  vesting.spend(
    datum(),
    Claim,
    ref(),
    tx_with(beneficiary, interval.everything),
  )
}

test fail_claim_wrong_signer() fail {
  vesting.spend(
    datum(),
    Claim,
    ref(),
    tx_with(stranger, interval.after(release)),
  )
}

test fail_claim_by_owner() fail {
  vesting.spend(datum(), Claim, ref(), tx_with(owner, interval.after(release)))
}

test success_cancel_before_release() {
  vesting.spend(
    datum(),
    Cancel,
    ref(),
    tx_with(owner, interval.before(release - 1)),
  )
}

test fail_cancel_after_release() fail {
  vesting.spend(datum(), Cancel, ref(), tx_with(owner, interval.after(release)))
}

test fail_cancel_wrong_signer() fail {
  vesting.spend(
    datum(),
    Cancel,
    ref(),
    tx_with(beneficiary, interval.before(release - 1)),
  )
}

test fail_without_datum() fail {
  vesting.spend(
    None,
    Claim,
    ref(),
    tx_with(beneficiary, interval.after(release)),
  )
}
