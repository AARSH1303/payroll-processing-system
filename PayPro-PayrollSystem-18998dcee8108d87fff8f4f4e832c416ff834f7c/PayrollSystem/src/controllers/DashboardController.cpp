#include "DashboardController.h"
#include <drogon/drogon.h>
#include <stdexcept>

HttpResponsePtr DashboardController::makeError(HttpStatusCode code, const std::string& msg) {
    auto resp = HttpResponse::newHttpJsonResponse({{"error", msg}});
    resp->setStatusCode(code);
    return resp;
}

HttpResponsePtr DashboardController::makeJson(const json& body, HttpStatusCode code) {
    auto resp = HttpResponse::newHttpJsonResponse(body);
    resp->setStatusCode(code);
    resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    resp->addHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    resp->addHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    return resp;
}

// ── GET /api/dashboard/stats ─────────────────────────────────────
void DashboardController::getStats(const HttpRequestPtr& req,
                                   std::function<void(const HttpResponsePtr&)>&& cb) {
    try {
        json stats = repo_.getDashboardStats();
        cb(makeJson({
            {"success", true},
            {"stats",   stats}
        }));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}
