'use strict';

const { MAX_IMAGE_CALLS } = require('./image-service');

function call(client, method, params) {
  return new Promise((resolve, reject) => {
    client[method](params, (error, result) => error ? reject(error) : resolve(result));
  });
}

function isConditionFailure(error) {
  return !!error && ['OTSConditionCheckFail', 'OTSConditionCheckFailException'].includes(error.code || error.name);
}

function createTableStoreBudget({ TableStore, client, tableName, limit = MAX_IMAGE_CALLS }) {
  if (!TableStore || !client || !tableName) throw new Error('TableStore budget is not configured');
  let initPromise;
  let exhausted = false;

  async function ensureCounterRow() {
    if (!initPromise) {
      initPromise = call(client, 'putRow', {
        tableName,
        condition: new TableStore.Condition(TableStore.RowExistenceExpectation.EXPECT_NOT_EXIST, null),
        primaryKey: [{ scope: 'all' }],
        attributeColumns: [{ used: TableStore.Long.fromNumber(0) }]
      }).catch(error => {
        if (isConditionFailure(error)) return;
        initPromise = null;
        throw error;
      });
    }
    await initPromise;
  }

  async function reserve() {
    if (exhausted) return false;
    await ensureCounterRow();
    try {
      await call(client, 'updateRow', {
        tableName,
        condition: new TableStore.Condition(
          TableStore.RowExistenceExpectation.EXPECT_EXIST,
          new TableStore.SingleColumnCondition(
            'used',
            TableStore.Long.fromNumber(limit - 1),
            TableStore.ComparatorType.LESS_THAN
          )
        ),
        primaryKey: [{ scope: 'all' }],
        updateOfAttributeColumns: [{ INCREMENT: [{ used: TableStore.Long.fromNumber(1) }] }]
      });
      return true;
    } catch (error) {
      if (isConditionFailure(error)) {
        exhausted = true;
        return false;
      }
      throw error;
    }
  }

  return { reserve };
}

function createAliyunBudget(env = process.env) {
  const required = ['TABLESTORE_ACCESS_KEY_ID', 'TABLESTORE_ACCESS_KEY_SECRET', 'TABLESTORE_ENDPOINT', 'TABLESTORE_INSTANCE', 'TABLESTORE_TABLE'];
  if (required.some(key => !env[key])) throw new Error('TableStore environment is incomplete');
  const TableStore = require('tablestore');
  const client = new TableStore.Client({
    accessKeyId: env.TABLESTORE_ACCESS_KEY_ID,
    secretAccessKey: env.TABLESTORE_ACCESS_KEY_SECRET,
    endpoint: env.TABLESTORE_ENDPOINT,
    instancename: env.TABLESTORE_INSTANCE
  });
  return createTableStoreBudget({ TableStore, client, tableName: env.TABLESTORE_TABLE });
}

module.exports = { createTableStoreBudget, createAliyunBudget, isConditionFailure };
