#pragma once
#include "Employee.h"

// ============================================================
//  PartTimeEmployee
//  - Salary = hourly_rate × hours_worked
//  - No PF deduction
//  - Basic income tax if exceeds slab (simplified)
// ============================================================
class PartTimeEmployee : public Employee {
private:
    double hourly_rate;
    double hours_worked;

public:
    PartTimeEmployee() = default;
    PartTimeEmployee(const std::string& id,
                     const std::string& emp_code,
                     const std::string& name,
                     const std::string& email,
                     const std::string& department,
                     int department_id,
                     double hourly_rate,
                     double hours_worked,
                     const std::string& join_date,
                     const std::string& status = "active");

    // ── Overrides ─────────────────────────────────────────────
    double      calculateSalary()  const override;
    json        generatePayslip()  const override;
    std::string getEmployeeType()  const override { return "parttime"; }
    double      getDeductions()    const override { return 0.0; } // no PF

    // ── Serialization ─────────────────────────────────────────
    json toJson() const override;

    // ── Accessors ─────────────────────────────────────────────
    double getHourlyRate()   const { return hourly_rate; }
    double getHoursWorked()  const { return hours_worked; }

    void setHourlyRate(double v)  { hourly_rate  = v; }
    void setHoursWorked(double v) { hours_worked = v; }
};
