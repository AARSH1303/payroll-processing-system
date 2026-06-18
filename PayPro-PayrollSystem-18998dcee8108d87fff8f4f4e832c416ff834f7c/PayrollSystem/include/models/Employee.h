#pragma once
#include <string>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

// ============================================================
//  Employee — Abstract base class
// ============================================================
class Employee {
protected:
    std::string id;           // UUID (from DB)
    std::string emp_code;
    std::string name;
    std::string email;
    std::string phone;
    std::string department;   // department name (joined)
    int         department_id;
    double      basic_salary;
    std::string join_date;    // ISO date string
    std::string status;       // active | inactive | terminated

public:
    Employee() = default;
    Employee(const std::string& id,
             const std::string& emp_code,
             const std::string& name,
             const std::string& email,
             const std::string& department,
             int department_id,
             double basic_salary,
             const std::string& join_date,
             const std::string& status = "active");

    virtual ~Employee() = default;

    // ── Pure virtual ──────────────────────────────────────────
    virtual double calculateSalary()  const = 0;
    virtual json   generatePayslip()  const = 0;

    // ── Virtual ───────────────────────────────────────────────
    virtual std::string getEmployeeType() const { return "employee"; }
    virtual double      getDeductions()   const { return 0.0; }

    // ── Serialization ─────────────────────────────────────────
    virtual json toJson() const;

    // ── Accessors ─────────────────────────────────────────────
    const std::string& getId()          const { return id; }
    const std::string& getEmpCode()     const { return emp_code; }
    const std::string& getName()        const { return name; }
    const std::string& getEmail()       const { return email; }
    const std::string& getPhone()       const { return phone; }
    const std::string& getDepartment()  const { return department; }
    int                getDeptId()      const { return department_id; }
    double             getBasicSalary() const { return basic_salary; }
    const std::string& getJoinDate()    const { return join_date; }
    const std::string& getStatus()      const { return status; }

    // ── Mutators ──────────────────────────────────────────────
    void setId(const std::string& v)         { id = v; }
    void setName(const std::string& v)       { name = v; }
    void setEmail(const std::string& v)      { email = v; }
    void setPhone(const std::string& v)      { phone = v; }
    void setDepartment(const std::string& v) { department = v; }
    void setDepartmentId(int v)              { department_id = v; }
    void setBasicSalary(double v)            { basic_salary = v; }
    void setStatus(const std::string& v)     { status = v; }
};
