# ShopLedger

A small Express point of sale app with inventory, GST invoices and a Khata credit ledger.

## Reviewer quick start

From the repository root, run these commands with Node.js 18 or newer:

```sh
npm install
node --test
node scripts/verify-all.js
```

`npm install` installs the app dependencies. The test runner should report **23 passed and 0 failed**. The verification script reads the seed JSON and uses separate in-memory copies for the settlement and stock examples. It prints the following on the bundled data:

```text
Invoice reconciliation (INR)
Order | Stored GST | Invoice GST | GST delta | Stored total | Invoice total | Total delta
1001 | 66.90 | 66.90 | 0.00 | 676.90 | 676.90 | 0.00
1002 | 45.90 | 45.90 | 0.00 | 963.90 | 963.90 | 0.00
1003 | 49.35 | 49.35 | 0.00 | 399.35 | 399.35 | 0.00
1004 | 104.50 | 104.50 | 0.00 | 2194.50 | 2194.50 | 0.00
1005 | 91.96 | 91.96 | 0.00 | 1041.96 | 1041.96 | 0.00
1006 | 155.61 | 155.61 | 0.00 | 1305.11 | 1305.11 | 0.00
1007 | 127.00 | 127.00 | 0.00 | 1407.00 | 1407.00 | 0.00
1008 | 90.00 | 90.00 | 0.00 | 590.00 | 590.00 | 0.00

Newest first: 1008 (15/03/2022), 1007 (04/03/2022), 1006 (18/02/2022), 1005 (02/02/2022), 1004 (30/01/2022), 1003 (14/01/2022), 1002 (05/01/2022), 1001 (28/12/2021)
From 2022-02-01: 1008 (15/03/2022), 1007 (04/03/2022), 1006 (18/02/2022), 1005 (02/02/2022)
To 2022-01-31: 1004 (30/01/2022), 1003 (14/01/2022), 1002 (05/01/2022), 1001 (28/12/2021)

Meera after settling "500" (INR): 1232.01 -> 732.01

Last unit sale and cancellation (SPC-001)
Before: stock=4, reserved=3
After selling: stock=3, reserved=3
After cancelling: stock=4, reserved=3
```

See [FINDINGS.md](FINDINGS.md) for the before and after comparisons and [the architecture diagram](docs/architecture.svg) for the modules involved.
