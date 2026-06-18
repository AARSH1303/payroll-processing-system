#pragma once
#include <string>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

// ============================================================
//  PayrollRepository — payroll runs, payslips, reports
// ============================================================
class PayrollRepository {
public:
    // Calls run_payroll(month, year) stored procedure
    json runPayroll(int month, int year);

    // Get payslip for employee in a given month (1-12)
    json getPayslip(const std::string& employee_id, int month, int year);

    // Department-wise salary summary
    json getDepartmentSummary();

    // Dashboard: total payroll cost, headcount, avg salary
    json getDashboardStats();

    // List all payroll runs
    json listPayrollRuns();
};
