# The Articles of the Two Hearths
## Proposed Garamov Dynastic Marriage and Household Continuity Settlement

**Status:** Proposed at Campaign Day 1; not ratified, not promulgated and not a source of current marital status.  
**Proposed second match:** Lady Mirelle Ashcombe, Warden of Blackfen.  
**Existing marriage:** Eldar Garamov and Grand Duchess Aliya Garamov (born Jamiyeva), married when Eldar was thirty-one.

### Purpose and limits

The Articles are a proposed constitutional settlement for a possible subsequent adult dynastic marriage. They do not declare that Garamov customary law already permits plural marriage, do not create a general right to multiple spouses, and do not give Eldar an automatic entitlement to a second marriage. The Articles can take effect only after the separate consent, High Court and religious-recognition questions below are answered through credible in-world process.

The proposal cannot be used to pressure a spouse, override a refusal, purchase consent through dowry, transfer Blackfen, change the Garamov Compact or pre-decide succession.

### Article I — Separate legal process

A subsequent marriage requires a documented state necessity, a separately negotiated adult marriage contract, free and informed consent from both Aliya Garamov (born Jamiyeva) and Mirelle Ashcombe, High Court review and formal registration. Each stage is independently recorded. A feast, betrothal, treaty or private affection is not a substitute for registration.

### Article II — Aliya's established marriage and civil regency

Aliya remains Eldar's established first wife, Grand Duchess and Standing Civil Regent. Her Writ, civil jurisdiction, property, name, independent judgement and control of her own attendants cannot be revoked, diminished or transferred by a proposed or completed subsequent marriage. She retains the right to disagree or refuse without forfeiting her existing position.

### Article III — Mirelle's independent standing

Mirelle remains Warden of Blackfen and retains her jurisdiction, property, title, obligations and political identity. A marriage, if one is later lawfully concluded, does not annex Blackfen, convert it into a Garamov estate or subordinate its courts and toll rights to Blackthorne Keep. Mirelle must be able to negotiate and refuse in her own capacity.

### Article IV — Consent and refusal

Aliya's consent and Mirelle's consent must be separately informed, explicit, uncoerced and recorded. Each woman is asked in her own private Parley; the player cannot mark consent or refusal on her behalf. Only a clear first-line decision generated in that participant's own response is recorded with the response text, participant identity and campaign day. An undecided, ambiguous or failed Parley response leaves consent pending. Silence, courtesy, affection, political pressure, household duty or Eldar's sovereign authority cannot be interpreted as consent. Either woman may decline. A refusal ends the proposal without retaliation or loss of existing rights. Consent to the Articles is not consent to a particular dowry, residence, contract clause or ceremonial arrangement; those terms require their own agreement.

### Article V — State necessity

The proposal must identify a concrete public interest that can be examined: for example, a verifiable cross-border security guarantee, a lawful grain-corridor compact or a documented constitutional continuity problem. Private desire, personal prestige or an invented emergency is insufficient. The High Court must distinguish actual state necessity from a negotiator's preferred political advantage. The submitted statement is an exhibit for review, not an established finding; only an affirmative ruling by the Domain High Court may mark the necessity as established.

### Article VI — High Court registration

The High Court must issue a docket, examine the evidence, verify both consents, hear the affected jurisdictions and record an explicit decision. Only an affirmative lawful registration moves the Articles from proposed to ratified. A contract may then be drafted and reviewed. The draft creates no dowry, grain transfer, property right or jurisdiction change. Its final terms require separate recorded acceptance by Eldar, Aliya and Mirelle; an unsigned draft is not binding. Only after the contract is explicitly ratified may the player choose a separate wedding action. The marriage itself remains a separate act and must be recorded only after the contract is validly concluded and all required recognition is resolved.

### Article VII — Succession and the Dynastic Register

Serella Garamov remains the established House heir at Campaign Day 1. Darian Garamov is Eldar's acknowledged natural son by Lady Eveline Rosenthal, but acknowledgement does not itself legitimize him or grant an automatic succession claim. No child of a future marriage acquires a rank or inheritance right merely from the wedding. Any change requires a separate lawful instrument, High Court adjudication and an updated Dynastic Register.

### Article VIII — Military and civil separation

Neither Aliya nor Mirelle automatically receives command of the Black Banner, the Domain Wardens or Cedric Ravenshield's Command Continuity Charter. Aliya's civil Regency Writ remains civil. Black Banner command remains governed by its existing oath and command charters. No marriage creates soldiers, household guards, funds, supply or new military headcount.

### Article IX — Household and personal independence

Each woman retains her own private household, attendants, correspondence, personal property and right to private counsel. Household precedence and ceremonial arrangements must be agreed rather than imposed. Eveline Rosenthal remains Darian's mother and independent co-parent; she is not converted into a wife or concubine by this proposal.

### Article X — Religious recognition remains unresolved

The Church of the First Light's doctrine on a second recognized marriage is not established by this proposal. Its competent authority must state whether it recognizes, rejects or declines to adjudicate the arrangement. A secular High Court docket must not be represented as Church approval. Until that issue is resolved, the Articles cannot be described as fully recognized by every institution.

### Runtime status vocabulary

- **proposed:** initial state; no rights or marriage status created.
- **awaiting_consent:** state necessity recorded; each woman's decision remains outstanding.
- **awaiting_other_consent:** one consent recorded; other consent still outstanding.
- **awaiting_high_court:** both consents recorded; court review outstanding.
- **ratified:** High Court has registered the Articles; a second marriage contract may be drafted.
- **solemnized:** separate marriage contract and wedding have been validly recorded.
- **declined:** either woman refused; proposal cannot proceed.
- **unresolved:** the Articles' separate `churchRecognition.status` remains unresolved; the competent Church authority has not determined its recognition.

The opening `churchRecognition.status` is `unresolved`, with Pontiff-King Aurelian IX as the existing Church authority. After High Court ratification and separate final signatures, the Dynasty panel can request his ruling through private Parley. Only an explicit first-line outcome from his response (`RECOGNIZED`, `NOT_RECOGNIZED` or `NO_JURISDICTION`) is recorded with his identity, response text and campaign day; an undecided or ambiguous reply leaves the state unresolved. A High Court docket or player-entered reference is not Church approval. Until a sourced ecclesiastical outcome exists, the wedding action remains locked.

**Current opening-state value:** `proposed`. Aliya and Mirelle's recorded consent values are both `pending`; no second marriage exists.
