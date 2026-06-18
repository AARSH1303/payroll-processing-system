#include "EmployeeController.h"
#include <drogon/drogon.h>
#include <stdexcept>

// ── Helpers ──────────────────────────────────────────────────────
HttpResponsePtr EmployeeController::makeError(HttpStatusCode code, const std::string& msg) {
    auto resp = HttpResponse::newHttpJsonResponse({{"error", msg}});
    resp->setStatusCode(code);
    return resp;
}

HttpResponsePtr EmployeeController::makeJson(const json& body, HttpStatusCode code) {
    auto resp = HttpResponse::newHttpJsonResponse(body);
    resp->setStatusCode(code);
    resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    resp->addHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    resp->addHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    return resp;
}

// ── POST /api/employees ──────────────────────────────────────────
void EmployeeController::addEmployee(const HttpRequestPtr& req,
                                     std::function<void(const HttpResponsePtr&)>&& cb) {
    // Handle CORS preflight
    if (req->getMethod() == Options) { cb(makeJson({}, k200OK)); return; }

    try {
        auto body = req->getJsonObject();
        if (!body) { cb(makeError(k400BadRequest, "Invalid JSON body")); return; }

        json data = *body;

        // Validate required fields
        for (const auto& f : {"emp_code", "name", "email", "employee_type", "department_id"}) {
            if (!data.contains(f) || data[f].is_null()) {
                cb(makeError(k400BadRequest, std::string("Missing required field: ") + f));
                return;
            }
        }

        // Check uniqueness
        if (repo_.existsByEmpCode(data["emp_code"].get<std::string>())) {
            cb(makeError(k409Conflict, "Employee code already exists")); return;
        }
        if (repo_.existsByEmail(data["email"].get<std::string>())) {
            cb(makeError(k409Conflict, "Email already registered")); return;
        }

        std::string newId = repo_.createEmployee(data);
        json resp_body    = repo_.getEmployeeById(newId);
        resp_body["message"] = "Employee created successfully";

        cb(makeJson(resp_body, k201Created));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── GET /api/employees ───────────────────────────────────────────
void EmployeeController::listEmployees(const HttpRequestPtr& req,
                                       std::function<void(const HttpResponsePtr&)>&& cb) {
    try {
        json employees = repo_.getAllEmployees();
        cb(makeJson({
            {"success",  true},
            {"count",    employees.size()},
            {"employees",employees}
        }));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── GET /api/employees/:id ───────────────────────────────────────
void EmployeeController::getEmployee(const HttpRequestPtr& req,
                                     std::function<void(const HttpResponsePtr&)>&& cb,
                                     std::string id) {
    try {
        json emp = repo_.getEmployeeById(id);
        if (emp.is_null()) { cb(makeError(k404NotFound, "Employee not found")); return; }
        cb(makeJson(emp));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── PUT /api/employees/:id ───────────────────────────────────────
void EmployeeController::updateEmployee(const HttpRequestPtr& req,
                                        std::function<void(const HttpResponsePtr&)>&& cb,
                                        std::string id) {
    if (req->getMethod() == Options) { cb(makeJson({}, k200OK)); return; }

    try {
        auto body = req->getJsonObject();
        if (!body) { cb(makeError(k400BadRequest, "Invalid JSON body")); return; }

        json existing = repo_.getEmployeeById(id);
        if (existing.is_null()) { cb(makeError(k404NotFound, "Employee not found")); return; }

        json updated = repo_.updateEmployee(id, *body);
        updated["message"] = "Employee updated successfully";
        cb(makeJson(updated));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}

// ── DELETE /api/employees/:id ────────────────────────────────────
void EmployeeController::deleteEmployee(const HttpRequestPtr& req,
                                        std::function<void(const HttpResponsePtr&)>&& cb,
                                        std::string id) {
    if (req->getMethod() == Options) { cb(makeJson({}, k200OK)); return; }

    try {
        json existing = repo_.getEmployeeById(id);
        if (existing.is_null()) { cb(makeError(k404NotFound, "Employee not found")); return; }

        bool ok = repo_.deleteEmployee(id);
        if (!ok) { cb(makeError(k500InternalServerError, "Delete failed")); return; }

        cb(makeJson({{"success", true}, {"message", "Employee terminated successfully"}, {"id", id}}));
    } catch (const std::exception& e) {
        cb(makeError(k500InternalServerError, e.what()));
    }
}
