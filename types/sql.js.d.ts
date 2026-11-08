/** Déclaration minimale de sql.js (SQLite en WebAssembly), utilisée par les tests. */
declare module "sql.js" {
  export type QueryExecResult = { columns: string[]; values: (string | number | Uint8Array | null)[][] };
  export class Database {
    constructor(data?: ArrayLike<number> | Buffer | null);
    run(sql: string): Database;
    exec(sql: string): QueryExecResult[];
    getRowsModified(): number;
    close(): void;
  }
  export type SqlJsStatic = { Database: typeof Database };
  export default function initSqlJs(config?: { locateFile?: (file: string) => string }): Promise<SqlJsStatic>;
}
