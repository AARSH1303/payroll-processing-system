#include "../../include/models/ContractEmployee.h"
#include <cmath>

ContractEmployee::ContractEmployee(const std::string& id,
                                   const std::string& emp_code,
                                   const std::string& name,
                                   const std::string& email,
                                   const std::string& department,
                                   int department_id,
                                   double contract_amount,
                                   const std::string& contract_end_date,
                                   const std::string& join_date,
                                   const std::string& status)
    : Employee(id, emp_code, name, email, department, department_id,
               0.0, join_date, status),
      contract_amount(contract_amount),
      contract_end_date(contract_end_date) {}

double ContractEmployee::computeTDS() const {
    return std::round(contract_amount * 0.10 * 100.0) / 100.0;
}

double ContractEmployee::calculateSalary() const {
    return contract_amount - computeTDS();
}

json ContractEmployee::generatePayslip() const {
    double tds  = computeTDS();
    double net  = calculateSalary();
    return {
        {"employee_id",        id},
        {"emp_code",           emp_code},
        {"name",               name},
        {"employee_type",      "Contract Employee"},
        {"department",         department},
        {"month_year",         ""},
        {"contract_end_date",  contract_end_date},
        {"earnings", {
            {"contract_amount", contract_amount}
        }},
        {"deductions", {
            {"tds_10_percent",   tds},
            {"total_deductions", tds}
        }},
        {"net_salary", net}
    };
}

json ContractEmployee::toJson() const {
    json j = Employee::toJson();
    j["contract_amount"]   = contract_amount;
    j["contract_end_date"] = contract_end_date;
    j["tds"]               = computeTDS();
    j["net_salary"]        = calculateSalary();
    return j;
}
