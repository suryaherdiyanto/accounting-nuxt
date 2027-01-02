import { Pool } from "pg"

export const dropTablesAndTypes = async (pool: Pool) => {
    await pool.query('DROP TABLE IF EXISTS chart_of_accounts CASCADE')
    await pool.query('DROP TABLE IF EXISTS filemanagers CASCADE')
    await pool.query('DROP TABLE IF EXISTS products CASCADE')
    await pool.query('DROP TABLE IF EXISTS categories CASCADE')
    await pool.query('DROP TABLE IF EXISTS categories_products CASCADE')
    await pool.query('DROP TABLE IF EXISTS countries CASCADE')
    await pool.query('DROP TABLE IF EXISTS currencies CASCADE')
    await pool.query('DROP TABLE IF EXISTS customers CASCADE')
    await pool.query('DROP TABLE IF EXISTS users_organizations CASCADE')
    await pool.query('DROP TABLE IF EXISTS organizations CASCADE')
    await pool.query('DROP TABLE IF EXISTS business_sectors CASCADE')
    await pool.query('DROP TABLE IF EXISTS timezones CASCADE')
    await pool.query('DROP TABLE IF EXISTS users CASCADE')
    await pool.query('DROP TABLE IF EXISTS products CASCADE')
    await pool.query('DROP TABLE IF EXISTS vendors CASCADE')
    await pool.query('DROP TABLE IF EXISTS drizzle.__drizzle_migrations CASCADE')
    await pool.query('DROP TYPE IF EXISTS account_type')
    await pool.query('DROP TYPE IF EXISTS product_type')
    await pool.query('DROP TYPE IF EXISTS storage_type')
    await pool.query('DROP TYPE IF EXISTS product_type')
}