#include "../../include/models/Employee.h"
#include <iomanip>
#include <sstream>

Employee::Employee(const std::string& id,
                   const std::string& emp_code,
                   const std::string& name,
                   const std::string& email,
                   const std::string& department,
                   int department_id,
                   double basic_salary,
                   const std::string& join_date,
                   const std::string& status)
    : id(id), emp_code(emp_code), name(name), email(email),
      department(department), department_id(department_id),
      basic_salary(basic_salary), join_date(join_date), status(status) {}

json Employee::toJson() const {
    return {
        {"id",            id},
        {"emp_code",      emp_code},
        {"name",          name},
        {"email",         email},
        {"phone",         phone},
        {"employee_type", getEmployeeType()},
        {"department",    department},
        {"department_id", department_id},
        {"basic_salary",  basic_salary},
        {"join_date",     join_date},
        {"status",        status}
    };
}
