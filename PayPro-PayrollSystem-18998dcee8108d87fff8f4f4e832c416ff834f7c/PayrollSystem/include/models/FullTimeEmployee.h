#pragma once
#include "Employee.h"

// ============================================================
//  FullTimeEmployee
//  - HRA  = 40% of basic_salary
//  - PF   = 12% of basic_salary (deduction)
//  - Tax  = Indian IT slabs on annual taxable income
//  - Net  = basic + HRA + bonus - PF - tax
// ============================================================
class FullTimeEmployee : public Employee {
private:
    double bonus;

    // Helpers
    double computeHRA()   const;    // 0.40 * basic
    double computePF()    const;    // 0.12 * basic
    double computeTax()   const;    // monthly slab tax

public:
    FullTimeEmployee() = default;
    FullTimeEmployee(const std::string& id,
                     const std::string& emp_code,
                     const std::string& name,
                     const std::string& email,
                     const std::string& department,
                     int department_id,
                     double basic_salary,
                     double bonus,
                     const std::string& join_date,
                     const std::string& status = "active");

    // ── Overrides ─────────────────────────────────────────────
    double      calculateSalary()  const override;
    json        generatePayslip()  const override;
    std::string getEmployeeType()  const override { return "fulltime"; }
    double      getDeductions()    const override;

    // ── Serialization ─────────────────────────────────────────
    json toJson() const override;

    // ── Accessors ─────────────────────────────────────────────
    double getBonus() const { return bonus; }
    double getHRA()   const { return computeHRA(); }
    double getPF()    const { return computePF(); }
    double getTax()   const { return computeTax(); }

    void setBonus(double v) { bonus = v; }
};
