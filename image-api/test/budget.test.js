'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTableStoreBudget } = require('../lib/budget');

test('TableStore SDK initializes with patched protobuf runtime', () => {
  const TableStore = require('tablestore');
  const client = new TableStore.Client({
    accessKeyId: 'test-id',
    secretAccessKey: 'test-secret',
    endpoint: 'https://example.invalid',
    instancename: 'test-instance'
  });
  assert.ok(client);
});

function fakeTableStore() {
  return {
    Long: { fromNumber: value => value },
    RowExistenceExpectation: { EXPECT_NOT_EXIST: 'not-exist', EXPECT_EXIST: 'exist' },
    ComparatorType: { LESS_THAN: 'less-than' },
    Condition: class { constructor(expectation, condition) { this.expectation = expectation; this.condition = condition; } },
    SingleColumnCondition: class { constructor(column, value, comparator) { Object.assign(this, { column, value, comparator }); } }
  };
}

test('increments one shared counter atomically and stops at the configured cap', async () => {
  const calls = [];
  let count = 0;
  const client = {
    putRow(params, done) { calls.push(['putRow', params]); done(null, {}); },
    updateRow(params, done) {
      calls.push(['updateRow', params]);
      if (count >= 2) return done(Object.assign(new Error('limit'), { code: 'OTSConditionCheckFail' }));
      count += 1;
      done(null, {});
    }
  };
  const budget = createTableStoreBudget({ TableStore: fakeTableStore(), client, tableName: 'usage', limit: 2 });
  assert.equal(await budget.reserve(), true);
  assert.equal(await budget.reserve(), true);
  assert.equal(await budget.reserve(), false);
  assert.equal(await budget.reserve(), false);
  assert.equal(calls.filter(([method]) => method === 'putRow').length, 1);
  assert.equal(calls.filter(([method]) => method === 'updateRow').length, 3);
  const update = calls.find(([method]) => method === 'updateRow')[1];
  assert.equal(update.condition.condition.value, 1);
  assert.equal(update.updateOfAttributeColumns[0].INCREMENT[0].used, 1);
});

test('does not convert TableStore outages into an exhausted budget', async () => {
  const client = {
    putRow(_params, done) { done(Object.assign(new Error('offline'), { code: 'NetworkError' })); },
    updateRow(_params, done) { done(null, {}); }
  };
  const budget = createTableStoreBudget({ TableStore: fakeTableStore(), client, tableName: 'usage', limit: 2 });
  await assert.rejects(budget.reserve(), /offline/);
});
