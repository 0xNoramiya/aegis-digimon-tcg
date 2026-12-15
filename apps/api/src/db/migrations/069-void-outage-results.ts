import type { Migration } from "#api/db/migrator";

export const voidOutageResults: Migration = {
  id: "069-void-outage-results",
  up: async (db) => {
    const drops = await db.query(
      "SELECT 1 FROM connection_drops WHERE dropped_at BETWEEN 1797271638608 AND 1797271694925 AND outcome='expired' LIMIT 1",
    );
    if (!drops.rows.length) return;
    await db.query(`
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
CREATE TEMP TABLE incident_matches ON COMMIT DROP AS
SELECT d.room_id AS room,d.match_id AS mid,a.match_id AS hid,a.record->>'mode' AS mode,
       a.record->>'reason' AS reason,a.finished_at AS fin,d.seat,d.dropped_at AS drop_ms,
       d.server_close_code AS close_code,d.offline_ms AS offline
FROM connection_drops d
JOIN account_recent_matches a ON a.account_id=d.account_id AND a.room_id=d.room_id
WHERE d.dropped_at BETWEEN 1797271638608 AND 1797271694925 AND d.outcome='expired'
  AND a.record->>'result'='loss'
  AND encode(sha256(convert_to(concat_ws('|',d.room_id,d.match_id,a.match_id,a.record->>'mode',
      a.record->>'reason',a.finished_at,d.seat,d.dropped_at,d.offline_ms,d.server_close_code),'UTF8')),'hex') IN (
      '67efbc39e206cf5ce363d14744ac3d831d3a82fedf2d0c1b34a6400cc47f927e',
      'ab3c05e8eb3fd5a107e211abde4e9dcc9d143f00fb361204517bcf913b4bbcfe',
      '5bc9a70f847755d88133295231ffde1eabac1f917c44354ea08ad643fa19cc7d',
      '8c76c5bdb2e69477ed856da0d6350d5b79fca13a19359f856cfb1c8e73656602',
      '4e80613a0a613804a2e9a02d9868e93595cdb30f188ecb6c8566b7dc38684557',
      '6423611f8e9f7616609ffdcf5cce244832561450578e13f381f5f6a359fc69c1',
      '37506c49f01b48345779f4b65104c3efef5f9500093e214bc87589a599e5eab9',
      '3ae4949116e2ed25c35ff7690769caaba76ce78fdcce31efea014a1306d8634d',
      '4d514f28a6d1c0c06fd766ce48023b64accebc780f5e49608fb75802e1075271',
      'cfab5606fa0e6152a674d828098ea4282d1270e71eb1d0e27f25c052d3d11e23',
      '57a6bbc595f68410a539fa3c1261bb88aec630c41fd21401b550cc026cdfa88e',
      '0f1a71e9a04c7fa2f2158bea93f808188e511dfa72d4e0fad5e4085fbb86be31',
      '2c2d38f5dccda5bad2c9a5aa6d467cdf41580c1c488477cae129b9798f6598d6',
      '5d96ce98abb55f0467e0bf420a6de773cd8665ba0a18bfe0d9ad36f8b899b8a4',
      '54ffb2970b7a08457a06b73e5850d98e04ce55b2c72067c344c64cfbe457130c',
      'fba51fd5bf58f1a121b221f011c673015608c22e0b026bdf4cd582c8118e5bdf',
      '26197d655210585c2925d2c84356f81d710f18e3f1350ac0df13422eac7d9423',
      '7058bab7dc01b663ea815e354b0ca92db4ea42b51dab1e98182d47643a54e588',
      '7c9237380cd60ec864c6044d75587d6ff5ad5903cb9b8117afbf56eaf0fc93a7',
      '11838f289722b7c5306d6df96f37667975dfee52714d9194e9ffe6814ae1b080',
      '0d2471ce6a665a0bf4cfcb7e30a4144e06e12b9bb84298adeea3437d4f755acd',
      '3979736acac5cc219b2dce0a383ea71deb0ee292b48f68b5982c84e4e2a0f6ca',
      'f8e70ea900820702b2ef88b5aa47c6f6e1b972c534fbb0d960247e91c69b2848',
      'e8649b0cff8c3b3aea50413dfad057f51f0e9d640448268ae4263190522527a3',
      'a54ce7cfd86ac3cfdaf7cc8788ca085544473538bd2ae9f0644ee87ba1f4c4fd',
      '643b44020037224212905fe391888e5b848eac07aec5ee2ff11c165ed982fecc',
      '9aefad2b2f9e4e33c53bb3b253cd2ed9bcee2c880911e934111c661de5fa47d2',
      '10ed7cc1d90d35d6c23e8ff0878dc2c971f694aaacc371c0f6430f2e32d238b4',
      '9234206e3649e3510bfd3787d30f9dd6f9c8b9fb5cf38c83ab766c13b6d76377',
      '8158eab8f6f1c10a3edaec8c564a50c1474be87de554781098fbd953dafaac83',
      '1499027fb1c499b3958da45754c4a7b7a4da07f83bf4905f98c0be2d827bef2f',
      'dad121e1dbc73be29c144ef819f5a91ed07d08c7fae83d0e39fb12cd8c5d1bd0'
  );
    `);
    const matches = await db.query("SELECT 1 FROM incident_matches LIMIT 1");
    if (!matches.rows.length) return;
    await db.query(`
CREATE TEMP TABLE incident_people ON COMMIT DROP AS
WITH losses AS (
  SELECT t.*, d.account_id AS loser, (a.record->>'opponentAccountId')::uuid AS winner
  FROM incident_matches t
  JOIN connection_drops d ON d.dropped_at BETWEEN 1797271638608 AND 1797271694925 AND d.match_id=t.mid AND d.room_id=t.room AND d.seat=t.seat
    AND d.dropped_at=t.drop_ms AND d.offline_ms=t.offline AND d.server_close_code=t.close_code
    AND d.outcome='expired' AND t.fin BETWEEN d.dropped_at AND d.dropped_at+d.offline_ms+500
  JOIN account_recent_matches a ON a.account_id=d.account_id AND a.room_id=t.room
    AND a.match_id=t.hid AND a.finished_at=t.fin AND a.record->>'result'='loss'
)
SELECT l.*, p.account_id, p.account_id=loser AS lost
FROM losses l
CROSS JOIN LATERAL (VALUES (loser),(winner)) p(account_id)
JOIN account_recent_matches a ON a.account_id=p.account_id AND a.room_id=l.room
  AND a.match_id=l.hid AND a.finished_at=l.fin AND a.record->>'mode'=l.mode
  AND a.record->>'reason'=l.reason AND a.record->>'result'=CASE WHEN p.account_id=loser THEN 'loss' ELSE 'win' END
JOIN account_deck_matches b ON b.account_id=p.account_id AND b.room_id=l.room
  AND (b.record->>'finishedAt')::bigint=l.fin AND b.record->>'result'=a.record->>'result' AND b.record->>'mode'=l.mode
WHERE NOT EXISTS (SELECT 1 FROM account_replays ar WHERE ar.match_id=l.hid AND ar.account_id=p.account_id
  AND (ar.saved_at IS NOT NULL OR ar.published_at IS NOT NULL));

CREATE TEMP TABLE adjustments ON COMMIT DROP AS
SELECT h.account_id,h.lost,p.id AS pair_id,p.result_id,p.format,p.season_id,
       u.rating_after-u.rating_before AS delta,u.peak_before,u.rating_after
FROM incident_people h
JOIN match_records m ON m.room_id=h.room AND m.winner_account_id=h.winner AND m.mode='ranked' AND m.reason=h.reason
JOIN ranked_pairs p ON p.result_id=m.id AND p.room_id=h.room AND p.match_log_id=h.mid
  AND p.status='finished' AND p.voided_at IS NULL
JOIN ranked_seasons s ON s.id=p.season_id AND NOT s.finalized
JOIN ranked_pair_players u ON u.pair_id=p.id AND u.account_id=h.account_id
WHERE h.mode='ranked' AND u.rating_after IS NOT NULL AND u.rating_before IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM ranked_game_reports g WHERE g.pair_id=p.id);

DO $validate$
BEGIN
  IF (SELECT count(*) FROM incident_matches)<>32 OR (SELECT count(*) FROM incident_people)<>54
    OR (SELECT count(DISTINCT room) FROM incident_people WHERE lost)<>32
    OR (SELECT count(*) FROM adjustments)<>12
    OR (SELECT count(DISTINCT account_id) FROM adjustments)<>12
    OR (SELECT count(DISTINCT pair_id) FROM adjustments)<>6
    OR EXISTS (SELECT 1 FROM adjustments WHERE (lost AND delta>=0) OR (NOT lost AND delta<=0))
  THEN RAISE EXCEPTION 'Incident manifest has changed or has already been applied'; END IF;
END
$validate$;

DO $repair$
DECLARE
  affected integer;
BEGIN
  PERFORM id FROM ranked_control WHERE id=1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No ranked control lock'; END IF;
  UPDATE ranked_pairs p SET voided_at=floor(extract(epoch FROM clock_timestamp())*1000)::bigint
  WHERE p.id IN (SELECT pair_id FROM adjustments) AND p.voided_at IS NULL;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>6 THEN RAISE EXCEPTION 'Expected 6 ranked pairs'; END IF;

  UPDATE ranked_ratings r SET rating=r.rating-a.delta
  FROM adjustments a WHERE r.account_id=a.account_id AND r.format=a.format AND r.rating>=a.delta;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>12 THEN RAISE EXCEPTION 'Expected 12 ratings'; END IF;

  UPDATE ranked_standings s SET rating=s.rating-a.delta,
    wins=s.wins-(NOT a.lost)::integer, losses=s.losses-a.lost::integer,
    peak_rating=CASE WHEN s.wins+s.losses+s.draws<=10 THEN NULL
      WHEN s.peak_rating=a.rating_after THEN greatest(coalesce(a.peak_before,0),s.rating-a.delta)
      ELSE s.peak_rating END
  FROM adjustments a WHERE s.account_id=a.account_id AND s.format=a.format AND s.season_id=a.season_id
    AND s.rating>=a.delta AND CASE WHEN a.lost THEN s.losses ELSE s.wins END>0;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>12 THEN RAISE EXCEPTION 'Expected 12 current standings'; END IF;

  UPDATE player_stats s SET ranked_wins=s.ranked_wins-(NOT a.lost)::integer,
    ranked_losses=s.ranked_losses-a.lost::integer
  FROM adjustments a WHERE s.account_id=a.account_id
    AND CASE WHEN a.lost THEN s.ranked_losses ELSE s.ranked_wins END>0;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>12 THEN RAISE EXCEPTION 'Expected 12 lifetime stats'; END IF;

  DELETE FROM competitive_match_facts f USING adjustments a
  WHERE f.match_id=a.result_id::text AND f.account_id=a.account_id AND f.origin='ranked';
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>12 THEN RAISE EXCEPTION 'Expected 12 ranked facts'; END IF;

  DELETE FROM match_deck_snapshots d USING adjustments a
  WHERE d.match_id=a.result_id AND d.account_id=a.account_id
    AND d.result=CASE WHEN a.lost THEN 'loss' ELSE 'win' END;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>12 THEN RAISE EXCEPTION 'Expected 12 ranked deck snapshots'; END IF;

  DELETE FROM account_deck_matches b USING incident_people h
  WHERE b.account_id=h.account_id AND b.room_id=h.room AND (b.record->>'finishedAt')::bigint=h.fin;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>54 THEN RAISE EXCEPTION 'Expected 54 deck history rows'; END IF;

  DELETE FROM account_recent_matches a USING incident_people h
  WHERE a.account_id=h.account_id AND a.room_id=h.room AND a.match_id=h.hid AND a.finished_at=h.fin;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>54 THEN RAISE EXCEPTION 'Expected 54 history rows'; END IF;
END
$repair$;
    `);
  },
};
