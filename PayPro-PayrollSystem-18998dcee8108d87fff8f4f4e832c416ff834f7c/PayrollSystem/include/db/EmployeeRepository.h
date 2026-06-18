#pragma once
#include <string>
#include <vector>
#include <memory>
#include <nlohmann/json.hpp>
#include "../models/Employee.h"

using json = nlohmann::json;

// ============================================================
//  EmployeeRepository — CRUD against the employees table
// ============================================================
class EmployeeRepository {
public:
    // Returns the new employee UUID as string
    std::string createEmployee(const json& data);

    // Returns array of all active employees as JSON
    json getAllEmployees();

    // Returns single employee JSON or null if not found
    json getEmployeeById(const std::string& id);

    // Returns updated employee JSON
    json updateEmployee(const std::string& id, const json& data);

    // Soft-delete: sets status = 'terminated'
    bool deleteEmployee(const std::string& id);

    // Check if emp_code or email already exists
    bool existsByEmpCode(const std::string& code);
    bool existsByEmail(const std::string& email);
};
