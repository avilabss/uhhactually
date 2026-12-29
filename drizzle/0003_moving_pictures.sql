-- The corrections the site came with get moving pictures, each chosen for its joke. The other three
-- keep their paintings.
UPDATE "corrections" SET "art" = "new"."art" FROM (VALUES
	('WKbsDE5kGZ', 'cats'),
	('FmdD5nHQrr', 'letter'),
	('oDnobDQCm7', 'specs'),
	('JUcKkHnVm5', 'moon'),
	('uMGonrNZGm', 'wake'),
	('wEnDqPhukd', 'devil'),
	('2WfofZVR3M', 'offended'),
	('v2RFnVjh9X', 'judge'),
	('xeUpEHicLz', 'folded'),
	('XKhcCtEzmn', 'miser'),
	('395WXvYpho', 'taste'),
	('4fE6FTgvtE', 'bath'),
	('DxvVsnu5eU', 'feast'),
	('wa9tYBfYLq', 'heads'),
	('HhDP2UJyRb', 'sip'),
	('b8hFLebmT9', 'nerves'),
	('J5d8mTwcYu', 'bighead'),
	('9aQKFMKQtQ', 'lounge'),
	('Ah6oMSUAKc', 'point'),
	('kZqnWJv7iq', 'pig'),
	('suyDf828u4', 'hat'),
	('mbbbbGgrbD', 'gertie'),
	('PqaKrSYpZg', 'peek')
) AS "new" ("id", "art") WHERE "corrections"."id" = "new"."id";
