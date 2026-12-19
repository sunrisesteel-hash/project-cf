import { connect } from '@tidbcloud/serverless';
export const getDb = (env) => connect({ url: env.TIDB_DATABASE_URL });
export const run = (env, sql, args = []) => getDb(env).execute(sql, args, { fullResult: true }); // INSERT -> {lastInsertId}
