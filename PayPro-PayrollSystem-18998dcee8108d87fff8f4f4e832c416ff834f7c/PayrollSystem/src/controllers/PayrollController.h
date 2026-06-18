#pragma once
#include <drogon/HttpController.h>
#include "../db/PayrollRepository.h"

using namespace drogon;

class PayrollController : public drogon::HttpController<PayrollController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(PayrollController::runPayroll,      "/api/payroll/run",             Post, Options);
        ADD_METHOD_TO(PayrollController::listPayrollRuns, "/api/payroll",                 Get);
        ADD_METHOD_TO(PayrollController::getPayslip,      "/api/payroll/{id}/{month}/{year}", Get);
    METHOD_LIST_END

    void runPayroll     (const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);
    void listPayrollRuns(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);
    void getPayslip     (const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb,
                         std::string id, std::string month, std::string year);

private:
    PayrollRepository repo_;
    HttpResponsePtr makeError(HttpStatusCode code, const std::string& msg);
    HttpResponsePtr makeJson(const json& body, HttpStatusCode code = k200OK);
};
