#include "../../include/db/EmployeeRepository.h"
#include "../../include/db/DatabaseManager.h"
#include <stdexcept>
#include <sstream>

// ── Helpers ──────────────────────────────────────────────────────
static json rowToJson(const pqxx::row& row) {
    json emp;
    emp["id"]              = row["id"].c_str();
    emp["emp_code"]        = row["emp_code"].c_str();
    emp["name"]            = row["name"].c_str();
    emp["email"]           = row["email"].c_str();
    emp["phone"]           = row["phone"].is_null() ? "" : row["phone"].c_str();
    emp["employee_type"]   = row["employee_type"].c_str();
    emp["department_id"]   = row["department_id"].as<int>();
    emp["department"]      = row["department"].is_null() ? "" : row["department"].c_str();
    emp["basic_salary"]    = row["basic_salary"].is_null()    ? 0.0 : row["basic_salary"].as<double>();
    emp["hourly_rate"]     = row["hourly_rate"].is_null()     ? 0.0 : row["hourly_rate"].as<double>();
    emp["bonus"]           = row["bonus"].is_null()           ? 0.0 : row["bonus"].as<double>();
    emp["contract_amount"] = row["contract_amount"].is_null() ? 0.0 : row["contract_amount"].as<double>();
    emp["contract_end_date"]=row["contract_end_date"].is_null()? "" : row["contract_end_date"].c_str();
    emp["join_date"]       = row["join_date"].c_str();
    emp["status"]          = row["status"].c_str();
    emp["created_at"]      = row["created_at"].c_str();
    return emp;
}

static const std::string SELECT_COLS = R"(
    SELECT e.id, e.emp_code, e.name, e.email, e.phone,
           e.employee_type, e.department_id, d.name AS department,
           e.basic_salary, e.hourly_rate, e.bonus,
           e.contract_amount, e.contract_end_date,
           e.join_date, e.status, e.created_at
    FROM employees e
    LEFT JOIN departments d ON d.id = e.department_id
)";

// ── CRUD ─────────────────────────────────────────────────────────

std::string EmployeeRepository::createEmployee(const json& data) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    std::string emp_code  = txn.quote(data.value("emp_code",      ""));
    std::string name      = txn.quote(data.value("name",          ""));
    std::string email     = txn.quote(data.value("email",         ""));
    std::string phone     = txn.quote(data.value("phone",         ""));
    std::string emp_type  = txn.quote(data.value("employee_type", "fulltime"));
    std::string dept_id   = std::to_string(data.value("department_id", 1));
    std::string basic     = std::to_string(data.value("basic_salary",    0.0));
    std::string hourly    = std::to_string(data.value("hourly_rate",      0.0));
    std::string bonus     = std::to_string(data.value("bonus",            0.0));
    std::string contract  = std::to_string(data.value("contract_amount",  0.0));
    std::string join_date = txn.quote(data.value("join_date", "today"));

    std::string contract_end = "NULL";
    if (data.contains("contract_end_date") && !data["contract_end_date"].get<std::string>().empty())
        contract_end = txn.quote(data["contract_end_date"].get<std::string>());

    std::string sql = R"(
        INSERT INTO employees
            (emp_code, name, email, phone, employee_type, department_id,
             basic_salary, hourly_rate, bonus, contract_amount, contract_end_date, join_date)
        VALUES ()" +
        emp_code + ", " + name + ", " + email + ", " + phone + ", " + emp_type + "::" + "employee_type_enum" + ", " +
        dept_id + ", " + basic + ", " + hourly + ", " + bonus + ", " + contract + ", " +
        contract_end + ", " + join_date +
        R"() RETURNING id::TEXT;)";

    auto result = txn.exec1(sql);
    std::string new_id = result[0].c_str();
    txn.commit();
    return new_id;
}

json EmployeeRepository::getAllEmployees() {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);
    auto result = txn.exec(SELECT_COLS + " WHERE e.status != 'terminated' ORDER BY e.created_at DESC");
    txn.commit();

    json arr = json::array();
    for (const auto& row : result) arr.push_back(rowToJson(row));
    return arr;
}

json EmployeeRepository::getEmployeeById(const std::string& id) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    std::string sql = SELECT_COLS + " WHERE e.id = " + txn.quote(id) + "::UUID";
    auto result = txn.exec(sql);
    txn.commit();

    if (result.empty()) return nullptr;
    return rowToJson(result[0]);
}

json EmployeeRepository::updateEmployee(const std::string& id, const json& data) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    std::ostringstream sets;
    bool first = true;
    auto addField = [&](const std::string& col, const std::string& val) {
        if (!first) sets << ", ";
        sets << col << " = " << val;
        first = false;
    };

    if (data.contains("name"))          addField("name",          txn.quote(data["name"].get<std::string>()));
    if (data.contains("email"))         addField("email",         txn.quote(data["email"].get<std::string>()));
    if (data.contains("phone"))         addField("phone",         txn.quote(data["phone"].get<std::string>()));
    if (data.contains("department_id")) addField("department_id", std::to_string(data["department_id"].get<int>()));
    if (data.contains("basic_salary"))  addField("basic_salary",  std::to_string(data["basic_salary"].get<double>()));
    if (data.contains("hourly_rate"))   addField("hourly_rate",   std::to_string(data["hourly_rate"].get<double>()));
    if (data.contains("bonus"))         addField("bonus",         std::to_string(data["bonus"].get<double>()));
    if (data.contains("contract_amount")) addField("contract_amount", std::to_string(data["contract_amount"].get<double>()));
    if (data.contains("status"))        addField("status",        txn.quote(data["status"].get<std::string>()) + "::employee_status_enum");

    if (first) { txn.commit(); return getEmployeeById(id); }

    std::string sql = "UPDATE employees SET " + sets.str() +
                      " WHERE id = " + txn.quote(id) + "::UUID";
    txn.exec(sql);
    txn.commit();
    return getEmployeeById(id);
}

bool EmployeeRepository::deleteEmployee(const std::string& id) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);
    auto result = txn.exec("UPDATE employees SET status = 'terminated' WHERE id = " +
                            txn.quote(id) + "::UUID");
    txn.commit();
    return result.affected_rows() > 0;
}

bool EmployeeRepository::existsByEmpCode(const std::string& code) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);
    auto r = txn.exec1("SELECT COUNT(*) FROM employees WHERE emp_code = " + txn.quote(code));
    txn.commit();
    return r[0].as<int>() > 0;
}

bool EmployeeRepository::existsByEmail(const std::string& email) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);
    auto r = txn.exec1("SELECT COUNT(*) FROM employees WHERE email = " + txn.quote(email));
    txn.commit();
    return r[0].as<int>() > 0;
}
