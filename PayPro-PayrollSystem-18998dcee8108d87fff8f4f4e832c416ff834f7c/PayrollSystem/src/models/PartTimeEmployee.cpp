#include "../../include/models/PartTimeEmployee.h"

PartTimeEmployee::PartTimeEmployee(const std::string& id,
                                   const std::string& emp_code,
                                   const std::string& name,
                                   const std::string& email,
                                   const std::string& department,
                                   int department_id,
                                   double hourly_rate,
                                   double hours_worked,
                                   const std::string& join_date,
                                   const std::string& status)
    : Employee(id, emp_code, name, email, department, department_id,
               0.0, join_date, status),
      hourly_rate(hourly_rate), hours_worked(hours_worked) {}

double PartTimeEmployee::calculateSalary() const {
    return hourly_rate * hours_worked;
}

json PartTimeEmployee::generatePayslip() const {
    double gross = calculateSalary();
    return {
        {"employee_id",   id},
        {"emp_code",      emp_code},
        {"name",          name},
        {"employee_type", "Part-Time Employee"},
        {"department",    department},
        {"month_year",    ""},
        {"earnings", {
            {"hourly_rate",   hourly_rate},
            {"hours_worked",  hours_worked},
            {"gross_salary",  gross}
        }},
        {"deductions", {
            {"provident_fund",  0.0},
            {"income_tax",      0.0},
            {"total_deductions", 0.0}
        }},
        {"net_salary", gross}
    };
}

json PartTimeEmployee::toJson() const {
    json j = Employee::toJson();
    j["hourly_rate"]  = hourly_rate;
    j["hours_worked"] = hours_worked;
    j["net_salary"]   = calculateSalary();
    return j;
}
