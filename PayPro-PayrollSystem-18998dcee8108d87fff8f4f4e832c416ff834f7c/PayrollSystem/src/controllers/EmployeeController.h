#pragma once
#include <drogon/HttpController.h>
#include "../db/EmployeeRepository.h"

using namespace drogon;

class EmployeeController : public drogon::HttpController<EmployeeController> {
public:
    METHOD_LIST_BEGIN
        ADD_METHOD_TO(EmployeeController::addEmployee,    "/api/employees",     Post,   Options);
        ADD_METHOD_TO(EmployeeController::listEmployees,  "/api/employees",     Get);
        ADD_METHOD_TO(EmployeeController::getEmployee,    "/api/employees/{id}",Get);
        ADD_METHOD_TO(EmployeeController::updateEmployee, "/api/employees/{id}",Put,    Options);
        ADD_METHOD_TO(EmployeeController::deleteEmployee, "/api/employees/{id}",Delete, Options);
    METHOD_LIST_END

    void addEmployee   (const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);
    void listEmployees (const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb);
    void getEmployee   (const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb, std::string id);
    void updateEmployee(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb, std::string id);
    void deleteEmployee(const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& cb, std::string id);

private:
    EmployeeRepository repo_;
    HttpResponsePtr makeError(HttpStatusCode code, const std::string& msg);
    HttpResponsePtr makeJson(const json& body, HttpStatusCode code = k200OK);
};
