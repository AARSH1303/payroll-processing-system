#pragma once
#include "Employee.h"

// ============================================================
//  ContractEmployee
//  - Salary = contract_amount - TDS (10%)
//  - No HRA, No PF
// ============================================================
class ContractEmployee : public Employee {
private:
    double      contract_amount;
    std::string contract_end_date;

    double computeTDS() const;  // 10% of contract_amount

public:
    ContractEmployee() = default;
    ContractEmployee(const std::string& id,
                     const std::string& emp_code,
                     const std::string& name,
                     const std::string& email,
                     const std::string& department,
                     int department_id,
                     double contract_amount,
                     const std::string& contract_end_date,
                     const std::string& join_date,
                     const std::string& status = "active");

    // ── Overrides ─────────────────────────────────────────────
    double      calculateSalary() const override;
    json        generatePayslip() const override;
    std::string getEmployeeType() const override { return "contract"; }
    double      getDeductions()   const override { return computeTDS(); }

    // ── Serialization ─────────────────────────────────────────
    json toJson() const override;

    // ── Accessors ─────────────────────────────────────────────
    double             getContractAmount()  const { return contract_amount; }
    const std::string& getContractEndDate() const { return contract_end_date; }
    double             getTDS()             const { return computeTDS(); }

    void setContractAmount(double v)               { contract_amount   = v; }
    void setContractEndDate(const std::string& v)  { contract_end_date = v; }
};
