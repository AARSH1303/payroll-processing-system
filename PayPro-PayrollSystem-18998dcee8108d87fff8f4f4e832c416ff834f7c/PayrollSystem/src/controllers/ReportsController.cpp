#include "ReportsController.h"
#include <drogon/drogon.h>
#include <stdexcept>

HttpResponsePtr ReportsController::makeError(HttpStatusCode code, const std::string& msg) {
    auto resp = HttpResponse::newHttpJsonResponse({{"error", msg}});
    resp->setStatusCode(code);
    return resp;
}

HttpResponsePtr ReportsController::makeJson(const json& body, HttpStatusCode code) {
    auto resp = HttpResponse::newHttpJsonResponse(body);
    resp->setStatusCode(code);
    resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    resp->addHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    resp->addHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    return resp;
}

// ── GET /api/reports/summary ─────────────────────────────────────
void ReportsController::getDeptSummary(const HttpRequestPtr& req,
                                       std::function<void(const HttpResponsePtr&)>&& cb) {
    try {
        json summary = repo_.getDepartmentSummary();
        cb(makeJson({
            {"success",     true},
            {"report_type", "department_cost_summary"},
            {"departments", summary}
        }));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}
