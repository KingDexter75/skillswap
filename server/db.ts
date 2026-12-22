import pg from 'pg';

// Le pilote convertit les colonnes « date » en objets Date, ce qui peut décaler le jour selon le fuseau.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export type Db = pg.Pool | pg.PoolClient;

// Une base lente ou absente doit produire une erreur en quelques secondes, pas des demandes bloquées sans fin.
export const connect = (connectionString: string) => {
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 5_000, statement_timeout: 10_000, idle_in_transaction_session_timeout: 10_000 });
  // Sans écouteur, une connexion inactive coupée par la base arrêterait le serveur.
  pool.on('error', (error) => console.error('Connexion à la base perdue :', error.message));
  return pool;
};

export const rows = async <T>(db: Db, sql: string, params: unknown[] = []): Promise<T[]> => (await db.query(sql, params)).rows as T[];

export const one = async <T>(db: Db, sql: string, params: unknown[] = []): Promise<T | undefined> => (await rows<T>(db, sql, params))[0];

export const transaction = async <T>(pool: pg.Pool, work: (db: pg.PoolClient) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};
