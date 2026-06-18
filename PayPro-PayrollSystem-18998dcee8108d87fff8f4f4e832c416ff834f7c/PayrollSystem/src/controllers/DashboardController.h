#pragma once
#include <drogon/HttpController.h>
#include "../db/PayrollRepository.h"

using namespace drogon;

class DashboardController : public drogon::HttpController<DashboardController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(DashboardController::getStats, "/api/dashboard/stats", Get);
    METHOD_LIST_END

    void getStats(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);

private:
    PayrollRepository repo_;
    HttpResponsePtr makeError(HttpStatusCode code, const std::string& msg);
    HttpResponsePtr makeJson(const json& body, HttpStatusCode code = k200OK);
};
