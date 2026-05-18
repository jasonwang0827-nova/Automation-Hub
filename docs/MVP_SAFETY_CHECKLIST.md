# MVP Safety Checklist

Use this checklist before each MVP trial session.

## Environment

- [ ] Environment mode is `mock`.
- [ ] No `real` mode exists.
- [ ] Database persistence is disabled.
- [ ] Real external operations are disabled.

## Email

- [ ] Email send is disabled.
- [ ] Gmail Send API is not connected.
- [ ] Outlook Send API is not connected.
- [ ] Email fetch is read-only.
- [ ] Copy/export actions are not treated as sending.
- [ ] `manually_sent` is local user confirmation only.

## HubSpot

- [ ] HubSpot write is disabled.
- [ ] HubSpot API is not connected.
- [ ] HubSpot token flow is not connected.
- [ ] HubSpot manual handoff is copy-text only.
- [ ] Marking handoff as manually entered only updates local state.

## OpenClaw

- [ ] Real OpenClaw execution is disabled.
- [ ] OpenClaw dry-run / mock boundaries remain active.
- [ ] OpenClaw cannot contact customers.
- [ ] OpenClaw cannot update HubSpot directly.

## Human Approval

- [ ] High-risk email requires human approval.
- [ ] Pricing requires human approval.
- [ ] Discount requires human approval.
- [ ] Inventory requires human approval.
- [ ] Payment requires human approval.
- [ ] Refund / replacement requires human approval.
- [ ] Complaint / legal-risk content requires human approval.
- [ ] High-risk drafts cannot be auto-approved.

## Audit

- [ ] Activity Timeline is enabled.
- [ ] Blocked operations write Activity Timeline.
- [ ] Manual send records write Activity Timeline.
- [ ] HubSpot handoff actions write Activity Timeline.
- [ ] `real_email_sent=false` appears in manual send metadata.

## Trial Stop Conditions

Stop the trial and review configuration if any of the following are true:

- Email send is enabled.
- HubSpot write is enabled.
- Real OpenClaw execution is enabled.
- Database persistence is enabled unexpectedly.
- High-risk draft can be approved without review.
- Activity Timeline does not record approval, handoff, or manual-send actions.
