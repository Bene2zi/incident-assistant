# Incident Assistant

A personal proof of concept that suggests how to solve an SAP support incident, based on similar incidents that were already resolved. Every suggestion shows its sources, and the assistant gives no suggestion when nothing fits.

Built with SAP CAP (Node.js), SAP HANA Cloud Vector Engine, SAP AI Core (generative AI hub) and SAP Fiori elements. It runs on SAP BTP, Cloud Foundry.

**[▶ Watch the 90-second demo](https://youtu.be/qPTKcpeRvkg)**

## The problem

Support teams solve the same problem more than once, because the earlier solution is described in different words. A keyword search for "supplier did not get paid" does not find "Vendor excluded from automatic payment run". A search by meaning does.

## How it works

```mermaid
flowchart LR
  UI[Fiori elements UI] --> AR[App router + XSUAA login]
  AR --> CAP[CAP service, Node.js]
  CAP -->|1. find similar incidents| HANA[(SAP HANA Cloud<br>incidents + vectors)]
  CAP -->|2. assess and write| LLM[SAP AI Core<br>orchestration + LLM]
```

1. When an incident is saved, SAP HANA Cloud creates an embedding of its title and description.
2. The user chooses **Suggest Resolution**. HANA returns the three closest resolved incidents.
3. Incidents below a minimum score are removed. If none is left, the LLM is not called.
4. The LLM decides for each remaining incident whether it is the same problem, and then writes the suggestion.
5. The service accepts only sources that the LLM approved and that were really sent to it. Otherwise it shows "No similar incident found."

The knowledge base grows with use: when a consultant resolves an incident, its solution is available for the next search. No model training is needed.

## Test results

Measured in December 2026 with `gpt-4.1-mini` and the embedding model `SAP_GXY.20250407`.

| Test | Result |
| --- | --- |
| Search: expected incident in the top 3 | 10 of 10 (9 in first place) |
| Suggestion cites an expected incident | 5 of 5 |
| No suggestion when nothing fits | 6 of 6 |

The test set is small, and the incidents and questions were created for this project. The results show that the approach works. They do not prove production quality.

## What I learned

A test with a real problem from my experience failed. The new incident was a dump about shared memory, and the assistant proposed the solution of a different memory dump, with a similarity score of 0.61. A stricter prompt did not solve it.

I changed the design instead of the wording. The LLM must now answer yes or no for each incident before it writes, in a fixed JSON structure, and the code discards the rejected ones. I also added tests for cases that must not get a suggestion.

## Design decisions

| Decision | Reason |
| --- | --- |
| Embeddings created inside SAP HANA Cloud | No extra service call, and data and vectors stay together |
| The code builds the source list, not the LLM | A cited source always exists |
| User text is always a bound SQL parameter | Prevents SQL injection |
| Role `consultant` is required | Every suggestion costs tokens |
| The suggestion is stored in its own field | A person reviews it before it becomes a resolution |

## Run it

You need an SAP HANA Cloud instance with natural language processing enabled, and SAP AI Core with the `extended` plan. **SAP AI Core charges for the tokens that you use.**

```bash
npm install
cf login
cds deploy --to hana:incident-assistant-db
cds bind -2 incident-assistant-aicore
cds watch --profile hybrid
```

Create the embeddings once, then run the tests in a second terminal:

```bash
curl -X POST http://localhost:4004/odata/v4/admin/embedMissing \
  -u alice: -H "Content-Type: application/json" -d '{}'

node scripts/evaluate.js               # search quality
node scripts/evaluate-suggestions.js   # suggestion quality, calls the LLM
```

`alice` is a mock user that exists only in development. Open `http://localhost:4004/launchpad.html#Incidents-manage` for the UI.

To deploy, run `mbt build` and `cf deploy mta_archives/incident-assistant_1.0.0.mtar`. Then assign the role collection *Incident Assistant Consultant* to your user.

## Known limitations

- The suggestion can still be wrong or incomplete. It is marked as AI-generated and needs a review.
- The assistant repeats what is in the knowledge base. A wrong resolution leads to a wrong suggestion.
- The minimum score of 0.53 comes from a small sample.
- All consultants see all incidents. There is no authorization per incident and no masking of personal data.
- The launchpad page is a sandbox for demos. A productive app would use SAP Build Work Zone.

## Data

All incidents in this repository are fictional. They contain no customer data.
