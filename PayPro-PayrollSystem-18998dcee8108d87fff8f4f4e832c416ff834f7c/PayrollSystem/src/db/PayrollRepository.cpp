#include "../../include/db/PayrollRepository.h"
#include "../../include/db/DatabaseManager.h"
#include <stdexcept>

json PayrollRepository::runPayroll(int month, int year) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    std::string sql = "SELECT run_payroll(" +
                      std::to_string(month) + ", " +
                      std::to_string(year)  + ")";
    auto result = txn.exec1(sql);
    txn.commit();

    return {
        {"success", true},
        {"message", result[0].c_str()},
        {"month",   month},
        {"year",    year}
    };
}

json PayrollRepository::getPayslip(const std::string& employee_id, int month, int year) {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    std::string sql = R"(
        SELECT
            ps.id, ps.employee_id,
            e.emp_code, e.name, e.email, e.employee_type,
            d.name AS department,
            pr.month, pr.year, pr.run_date,
            ps.basic_salary, ps.hra, ps.bonus, ps.gross_salary,
            ps.pf_deduction, ps.tax_deduction, ps.tds_deduction,
            ps.other_deductions, ps.net_salary,
            ps.working_days, ps.leaves_taken, ps.hours_worked,
            ps.generated_at
        FROM payslips ps
        JOIN employees e    ON e.id  = ps.employee_id
        JOIN payroll_runs pr ON pr.id = ps.payroll_run_id
        LEFT JOIN departments d ON d.id = e.department_id
        WHERE ps.employee_id = )" + txn.quote(employee_id) + "::UUID"
        + " AND pr.month = " + std::to_string(month)
        + " AND pr.year  = " + std::to_string(year);

    auto result = txn.exec(sql);
    txn.commit();

    if (result.empty()) return nullptr;

    const auto& row = result[0];
    return {
        {"payslip_id",       row["id"].c_str()},
        {"employee_id",      row["employee_id"].c_str()},
        {"emp_code",         row["emp_code"].c_str()},
        {"name",             row["name"].c_str()},
        {"email",            row["email"].c_str()},
        {"employee_type",    row["employee_type"].c_str()},
        {"department",       row["department"].is_null() ? "" : row["department"].c_str()},
        {"month",            row["month"].as<int>()},
        {"year",             row["year"].as<int>()},
        {"run_date",         row["run_date"].c_str()},
        {"earnings", {
            {"basic_salary", row["basic_salary"].as<double>()},
            {"hra",          row["hra"].as<double>()},
            {"bonus",        row["bonus"].as<double>()},
            {"gross_salary", row["gross_salary"].as<double>()}
        }},
        {"deductions", {
            {"pf",              row["pf_deduction"].as<double>()},
            {"income_tax",      row["tax_deduction"].as<double>()},
            {"tds",             row["tds_deduction"].as<double>()},
            {"other",           row["other_deductions"].as<double>()}
        }},
        {"net_salary",       row["net_salary"].as<double>()},
        {"working_days",     row["working_days"].as<int>()},
        {"leaves_taken",     row["leaves_taken"].as<int>()},
        {"hours_worked",     row["hours_worked"].is_null() ? 0.0 : row["hours_worked"].as<double>()},
        {"generated_at",     row["generated_at"].c_str()}
    };
}

json PayrollRepository::getDepartmentSummary() {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    auto result = txn.exec(R"(
        SELECT
            department_id,
            department_name,
            manager_name,
            budget,
            headcount,
            total_basic,
            total_hra,
            total_pf,
            total_contract,
            budget_remaining
        FROM department_cost_view
        ORDER BY department_name
    )");
    txn.commit();

    json arr = json::array();
    for (const auto& row : result) {
        arr.push_back({
            {"department_id",    row["department_id"].as<int>()},
            {"department_name",  row["department_name"].c_str()},
            {"manager_name",     row["manager_name"].is_null() ? "" : row["manager_name"].c_str()},
            {"budget",           row["budget"].as<double>()},
            {"headcount",        row["headcount"].as<int>()},
            {"total_basic",      row["total_basic"].as<double>()},
            {"total_hra",        row["total_hra"].as<double>()},
            {"total_pf",         row["total_pf"].as<double>()},
            {"total_contract",   row["total_contract"].as<double>()},
            {"budget_remaining", row["budget_remaining"].is_null() ? 0.0 : row["budget_remaining"].as<double>()}
        });
    }
    return arr;
}

json PayrollRepository::getDashboardStats() {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    // Total headcount by status
    auto r_head = txn.exec(R"(
        SELECT status, COUNT(*) AS cnt FROM employees GROUP BY status
    )");

    int active = 0, inactive = 0;
    for (const auto& row : r_head) {
        std::string s = row["status"].c_str();
        if (s == "active")   active   = row["cnt"].as<int>();
        if (s == "inactive") inactive = row["cnt"].as<int>();
    }

    // Latest payroll run stats
    auto r_pay = txn.exec(R"(
        SELECT
            pr.month, pr.year, pr.total_amount,
            COUNT(ps.id)      AS employee_count,
            AVG(ps.net_salary) AS avg_net_salary,
            SUM(ps.pf_deduction) AS total_pf,
            SUM(ps.tax_deduction + ps.tds_deduction) AS total_tax
        FROM payroll_runs pr
        LEFT JOIN payslips ps ON ps.payroll_run_id = pr.id
        WHERE pr.status = 'completed'
        GROUP BY pr.id
        ORDER BY pr.year DESC, pr.month DESC
        LIMIT 1
    )");
    txn.commit();

    json stats;
    stats["active_headcount"]   = active;
    stats["inactive_headcount"] = inactive;
    stats["total_headcount"]    = active + inactive;

    if (!r_pay.empty()) {
        const auto& p = r_pay[0];
        stats["latest_payroll"] = {
            {"month",          p["month"].as<int>()},
            {"year",           p["year"].as<int>()},
            {"total_amount",   p["total_amount"].is_null() ? 0.0 : p["total_amount"].as<double>()},
            {"employee_count", p["employee_count"].as<int>()},
            {"avg_net_salary", p["avg_net_salary"].is_null() ? 0.0 : p["avg_net_salary"].as<double>()},
            {"total_pf",       p["total_pf"].is_null() ? 0.0 : p["total_pf"].as<double>()},
            {"total_tax",      p["total_tax"].is_null() ? 0.0 : p["total_tax"].as<double>()}
        };
    } else {
        stats["latest_payroll"] = nullptr;
    }
    return stats;
}

json PayrollRepository::listPayrollRuns() {
    auto& conn = DatabaseManager::getInstance().getConnection();
    pqxx::work txn(conn);

    auto result = txn.exec(R"(
        SELECT id, month, year, run_date, run_by, status, total_amount
        FROM payroll_runs
        ORDER BY year DESC, month DESC
    )");
    txn.commit();

    json arr = json::array();
    for (const auto& row : result) {
        arr.push_back({
            {"id",           row["id"].c_str()},
            {"month",        row["month"].as<int>()},
            {"year",         row["year"].as<int>()},
            {"run_date",     row["run_date"].c_str()},
            {"run_by",       row["run_by"].is_null() ? "" : row["run_by"].c_str()},
            {"status",       row["status"].c_str()},
            {"total_amount", row["total_amount"].is_null() ? 0.0 : row["total_amount"].as<double>()}
        });
    }
    return arr;
}
