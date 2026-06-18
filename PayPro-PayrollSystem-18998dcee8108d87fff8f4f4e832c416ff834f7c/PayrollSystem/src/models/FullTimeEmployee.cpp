#include "../../include/models/FullTimeEmployee.h"
#include <cmath>

FullTimeEmployee::FullTimeEmployee(const std::string& id,
                                   const std::string& emp_code,
                                   const std::string& name,
                                   const std::string& email,
                                   const std::string& department,
                                   int department_id,
                                   double basic_salary,
                                   double bonus,
                                   const std::string& join_date,
                                   const std::string& status)
    : Employee(id, emp_code, name, email, department, department_id,
               basic_salary, join_date, status),
      bonus(bonus) {}

// ── Computations ─────────────────────────────────────────────────

double FullTimeEmployee::computeHRA() const {
    return basic_salary * 0.40;
}

double FullTimeEmployee::computePF() const {
    return basic_salary * 0.12;
}

double FullTimeEmployee::computeTax() const {
    // Annual taxable income = (basic + HRA + bonus - PF) * 12
    double annual = (basic_salary + computeHRA() + bonus - computePF()) * 12.0;
    double annual_tax = 0.0;

    // Indian IT Old Regime Slabs
    if (annual <= 250000.0) {
        annual_tax = 0.0;
    } else if (annual <= 500000.0) {
        annual_tax = (annual - 250000.0) * 0.05;
    } else if (annual <= 1000000.0) {
        annual_tax = 12500.0 + (annual - 500000.0) * 0.20;
    } else {
        annual_tax = 112500.0 + (annual - 1000000.0) * 0.30;
    }

    // Add education cess 4%
    annual_tax += annual_tax * 0.04;

    return std::round(annual_tax / 12.0 * 100.0) / 100.0; // monthly tax
}

// ── Overrides ────────────────────────────────────────────────────

double FullTimeEmployee::calculateSalary() const {
    return basic_salary + computeHRA() + bonus - computePF() - computeTax();
}

double FullTimeEmployee::getDeductions() const {
    return computePF() + computeTax();
}

json FullTimeEmployee::generatePayslip() const {
    double hra    = computeHRA();
    double pf     = computePF();
    double tax    = computeTax();
    double gross  = basic_salary + hra + bonus;
    double net    = calculateSalary();

    return {
        {"employee_id",       id},
        {"emp_code",          emp_code},
        {"name",              name},
        {"employee_type",     "Full-Time Employee"},
        {"department",        department},
        {"month_year",        ""},           // filled by controller
        {"earnings", {
            {"basic_salary",  basic_salary},
            {"hra",           hra},
            {"bonus",         bonus},
            {"gross_salary",  gross}
        }},
        {"deductions", {
            {"provident_fund",  pf},
            {"income_tax",      tax},
            {"total_deductions", getDeductions()}
        }},
        {"net_salary", net}
    };
}

json FullTimeEmployee::toJson() const {
    json j = Employee::toJson();
    j["bonus"]        = bonus;
    j["hra"]          = computeHRA();
    j["pf"]           = computePF();
    j["monthly_tax"]  = computeTax();
    j["net_salary"]   = calculateSalary();
    return j;
}
