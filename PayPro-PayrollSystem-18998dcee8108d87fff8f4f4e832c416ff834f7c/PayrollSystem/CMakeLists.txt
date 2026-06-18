cmake_minimum_required(VERSION 3.15)
project(PayrollSystem VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# ── Output directory ─────────────────────────────────────────────
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_BINARY_DIR}/bin)

# ── Find packages ────────────────────────────────────────────────
find_package(Drogon CONFIG REQUIRED)
find_package(PostgreSQL REQUIRED)

# nlohmann_json — try system install first, fallback to FetchContent
find_package(nlohmann_json 3.9 QUIET)
if(NOT nlohmann_json_FOUND)
    include(FetchContent)
    FetchContent_Declare(
        nlohmann_json
        URL https://github.com/nlohmann/json/releases/download/v3.11.3/json.tar.xz
    )
    FetchContent_MakeAvailable(nlohmann_json)
endif()

# libpqxx — must be installed; on Windows via vcpkg
find_package(libpqxx CONFIG QUIET)
if(NOT libpqxx_FOUND)
    # Try pkg-config fallback
    find_package(PkgConfig REQUIRED)
    pkg_check_modules(PQXX REQUIRED libpqxx)
endif()

# ── Source files ─────────────────────────────────────────────────
set(MODEL_SOURCES
    src/models/Employee.cpp
    src/models/FullTimeEmployee.cpp
    src/models/PartTimeEmployee.cpp
    src/models/ContractEmployee.cpp
)

set(DB_SOURCES
    src/db/DatabaseManager.cpp
    src/db/EmployeeRepository.cpp
    src/db/PayrollRepository.cpp
)

set(CONTROLLER_SOURCES
    src/controllers/EmployeeController.cpp
    src/controllers/PayrollController.cpp
    src/controllers/ReportsController.cpp
    src/controllers/DashboardController.cpp
)

set(ALL_SOURCES
    src/main.cpp
    ${MODEL_SOURCES}
    ${DB_SOURCES}
    ${CONTROLLER_SOURCES}
)

# ── Target ───────────────────────────────────────────────────────
add_executable(${PROJECT_NAME} ${ALL_SOURCES})

target_include_directories(${PROJECT_NAME} PRIVATE
    ${CMAKE_SOURCE_DIR}/include
    ${PostgreSQL_INCLUDE_DIRS}
)

# ── Link libraries ───────────────────────────────────────────────
if(libpqxx_FOUND)
    target_link_libraries(${PROJECT_NAME} PRIVATE
        Drogon::Drogon
        nlohmann_json::nlohmann_json
        libpqxx::pqxx
        ${PostgreSQL_LIBRARIES}
    )
else()
    target_link_libraries(${PROJECT_NAME} PRIVATE
        Drogon::Drogon
        nlohmann_json::nlohmann_json
        ${PQXX_LIBRARIES}
        ${PostgreSQL_LIBRARIES}
    )
    target_include_directories(${PROJECT_NAME} PRIVATE ${PQXX_INCLUDE_DIRS})
endif()

# ── Compiler warnings ────────────────────────────────────────────
if(MSVC)
    target_compile_options(${PROJECT_NAME} PRIVATE /W4)
else()
    target_compile_options(${PROJECT_NAME} PRIVATE -Wall -Wextra -Wpedantic)
endif()

# ── Copy .env to build directory ─────────────────────────────────
if(EXISTS "${CMAKE_SOURCE_DIR}/.env")
    configure_file("${CMAKE_SOURCE_DIR}/.env"
                   "${CMAKE_BINARY_DIR}/bin/.env" COPYONLY)
endif()

message(STATUS "==============================================")
message(STATUS "  PayrollSystem Build Configuration")
message(STATUS "  C++ Standard : ${CMAKE_CXX_STANDARD}")
message(STATUS "  Build Type   : ${CMAKE_BUILD_TYPE}")
message(STATUS "  Output Dir   : ${CMAKE_RUNTIME_OUTPUT_DIRECTORY}")
message(STATUS "==============================================")
