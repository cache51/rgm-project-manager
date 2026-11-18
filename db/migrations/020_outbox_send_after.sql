-- A digest that waits.
--
-- Comments and status changes now mail, coalesced per bug: the first change opens an
-- outbox row, later changes append to it, and the worker sends one message per bug per
-- window. Coalescing needs the row to stay claimable-but-not-yet-due, which is what
-- send_after is for — a second table or a scheduler would be a lot of machinery for one
-- timestamp.
ALTER TABLE notifications_outbox ADD COLUMN send_after timestamp with time zone;

-- The claim query filters on it. Partial, because only pending rows are ever claimed.
CREATE INDEX outbox_send_after ON notifications_outbox (status, send_after)
  WHERE status = 'pending';