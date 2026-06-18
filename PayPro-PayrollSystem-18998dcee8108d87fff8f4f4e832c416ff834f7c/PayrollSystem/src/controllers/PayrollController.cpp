#include "PayrollController.h"
#include <drogon/drogon.h>
#include <stdexcept>

HttpResponsePtr PayrollController::makeError(HttpStatusCode code, const std::string& msg) {
    auto resp = HttpResponse::newHttpJsonResponse({{"error", msg}});
    resp->setStatusCode(code);
    return resp;
}

HttpResponsePtr PayrollController::makeJson(const json& body, HttpStatusCode code) {
    auto resp = HttpResponse::newHttpJsonResponse(body);
    resp->setStatusCode(code);
    resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    resp->addHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    resp->addHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    return resp;
}

// ── POST /api/payroll/run ────────────────────────────────────────
void PayrollController::runPayroll(const HttpRequestPtr& req,
                                   std::function<void(const HttpResponsePtr&)>&& cb) {
    if (req->getMethod() == Options) { cb(makeJson({}, k200OK)); return; }

    try {
        auto body = req->getJsonObject();
        if (!body) { cb(makeError(k400BadRequest, "Invalid JSON: expected {month, year}")); return; }

        json data = *body;
        if (!data.contains("month") || !data.contains("year")) {
            cb(makeError(k400BadRequest, "month and year are required")); return;
        }

        int month = data["month"].get<int>();
        int year  = data["year"].get<int>();

        if (month < 1 || month > 12) { cb(makeError(k400BadRequest, "month must be 1-12")); return; }
        if (year < 2000)             { cb(makeError(k400BadRequest, "year must be >= 2000")); return; }

        json result = repo_.runPayroll(month, year);
        cb(makeJson(result, k200OK));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── GET /api/payroll ─────────────────────────────────────────────
void PayrollController::listPayrollRuns(const HttpRequestPtr& req,
                                        std::function<void(const HttpResponsePtr&)>&& cb) {
    try {
        json runs = repo_.listPayrollRuns();
        cb(makeJson({{"success", true}, {"runs", runs}}));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── GET /api/payroll/:id/:month/:year ────────────────────────────
void PayrollController::getPayslip(const HttpRequestPtr& req,
                                   std::function<void(const HttpResponsePtr&)>&& cb,
                                   std::string id, std::string month, std::string year) {
    try {
        int m = std::stoi(month);
        int y = std::stoi(year);
        if (m < 1 || m > 12) { cb(makeError(k400BadRequest, "month must be 1-12")); return; }

        json payslip = repo_.getPayslip(id, m, y);
        if (payslip.is_null()) {
            cb(makeError(k404NotFound, "Payslip not found for given employee and month/year"));
            return;
        }
        cb(makeJson(payslip));
    } catch (const std::invalid_argument&) {
        cb(makeError(k400BadRequest, "month and year must be integers"));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}
