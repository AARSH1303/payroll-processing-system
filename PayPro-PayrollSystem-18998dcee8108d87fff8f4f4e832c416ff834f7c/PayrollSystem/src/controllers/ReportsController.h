#pragma once
#include <drogon/HttpController.h>
#include "../db/PayrollRepository.h"

using namespace drogon;

class ReportsController : public drogon::HttpController<ReportsController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(ReportsController::getDeptSummary, "/api/reports/summary", Get);
    METHOD_LIST_END

    void getDeptSummary(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);

private:
    PayrollRepository repo_;
    HttpResponsePtr makeError(HttpStatusCode code, const std::string& msg);
    HttpResponsePtr makeJson(const json& body, HttpStatusCode code = k200OK);
};
