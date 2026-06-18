#pragma once
#include <string>
#include <memory>
#include <pqxx/pqxx>

// ============================================================
//  DatabaseManager — Singleton wrapping libpqxx connection
// ============================================================
class DatabaseManager {
public:
    static DatabaseManager& getInstance();

    // Returns a raw connection (caller manages transactions)
    pqxx::connection& getConnection();

    // Convenience: execute a non-returning query
    void execute(const std::string& sql);

    // Prevent copy
    DatabaseManager(const DatabaseManager&) = delete;
    DatabaseManager& operator=(const DatabaseManager&) = delete;

private:
    DatabaseManager();

    std::unique_ptr<pqxx::connection> conn_;
    std::string buildConnString();
};
