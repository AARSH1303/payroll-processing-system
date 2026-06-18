#include "../../include/db/DatabaseManager.h"
#include <cstdlib>
#include <stdexcept>
#include <string>

// ── Helpers ──────────────────────────────────────────────────────
static std::string getEnv(const char* key, const char* defaultVal = "") {
    const char* val = std::getenv(key);
    return val ? std::string(val) : std::string(defaultVal);
}

// ── Singleton ────────────────────────────────────────────────────
DatabaseManager& DatabaseManager::getInstance() {
    static DatabaseManager instance;
    return instance;
}

DatabaseManager::DatabaseManager() {
    std::string connStr = buildConnString();
    try {
        conn_ = std::make_unique<pqxx::connection>(connStr);
        if (!conn_->is_open()) {
            throw std::runtime_error("DatabaseManager: Could not open PostgreSQL connection.");
        }
    } catch (const std::exception& e) {
        throw std::runtime_error(std::string("DatabaseManager init failed: ") + e.what());
    }
}

std::string DatabaseManager::buildConnString() {
    std::string host   = getEnv("DB_HOST",     "localhost");
    std::string port   = getEnv("DB_PORT",     "5432");
    std::string dbname = getEnv("DB_NAME",     "payroll_db");
    std::string user   = getEnv("DB_USER",     "postgres");
    std::string pass   = getEnv("DB_PASSWORD", "avirat");

    return "host="     + host   +
           " port="    + port   +
           " dbname="  + dbname +
           " user="    + user   +
           " password="+ pass   +
           " connect_timeout=10";
}

pqxx::connection& DatabaseManager::getConnection() {
    // Reconnect if dropped
    if (!conn_ || !conn_->is_open()) {
        conn_ = std::make_unique<pqxx::connection>(buildConnString());
    }
    return *conn_;
}

void DatabaseManager::execute(const std::string& sql) {
    pqxx::work txn(getConnection());
    txn.exec(sql);
    txn.commit();
}
