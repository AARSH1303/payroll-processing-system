#include <drogon/drogon.h>
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <cstdlib>

// ── Simple .env parser ────────────────────────────────────────────
// Reads KEY=VALUE pairs from .env and sets them as env variables.
// Lines starting with # are comments; blank lines are ignored.
static void loadDotEnv(const std::string& filepath = ".env") {
    std::ifstream file(filepath);
    if (!file.is_open()) {
        std::cerr << "[warn] .env file not found at '" << filepath
                  << "', using existing environment variables.\n";
        return;
    }
    std::string line;
    while (std::getline(file, line)) {
        if (line.empty() || line[0] == '#') continue;
        auto eq = line.find('=');
        if (eq == std::string::npos) continue;
        std::string key = line.substr(0, eq);
        std::string val = line.substr(eq + 1);
        // Strip surrounding quotes
        if (val.size() >= 2 && val.front() == '"' && val.back() == '"')
            val = val.substr(1, val.size() - 2);
#ifdef _WIN32
        _putenv_s(key.c_str(), val.c_str());
#else
        setenv(key.c_str(), val.c_str(), 1);
#endif
    }
    std::cout << "[info] Loaded environment from " << filepath << "\n";
}

int main() {
    // 1. Load .env
    loadDotEnv(".env");

    // 2. Configure Drogon
    drogon::app()
        .setLogPath("./")
        .setLogLevel(trantor::Logger::kInfo)
        .addListener("0.0.0.0", 8080)
        .setThreadNum(4)
        .setMaxConnectionNum(1000)
        .setMaxConnectionNumPerIP(100)
        .setIdleConnectionTimeout(60)
        // Global CORS filter (also handles per-controller)
        .registerPreRoutingAdvice([](const drogon::HttpRequestPtr& req,
                                     drogon::AdviceCallback&&     stop,
                                     drogon::AdviceChainCallback&& next) {
            if (req->getMethod() == drogon::Options) {
                auto resp = drogon::HttpResponse::newHttpResponse();
                resp->addHeader("Access-Control-Allow-Origin",  "http://localhost:5173");
                resp->addHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
                resp->addHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
                resp->addHeader("Access-Control-Max-Age",       "86400");
                resp->setStatusCode(drogon::k200OK);
                stop(resp);
            } else {
                next();
            }
        });

    // 3. Initialize DB connection eagerly (fail fast)
    try {
        auto& db = DatabaseManager::getInstance();
        (void)db;
        std::cout << "[info] PostgreSQL connected successfully.\n";
    } catch (const std::exception& e) {
        std::cerr << "[fatal] DB connection failed: " << e.what() << "\n";
        return 1;
    }

    // 4. Start server
    std::cout << "[info] Payroll API server starting on http://0.0.0.0:8080\n";
    std::cout << "[info] CORS enabled for http://localhost:5173\n";
    drogon::app().run();
    return 0;
}
