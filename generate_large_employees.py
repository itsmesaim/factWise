import json
import random
from datetime import datetime, timedelta

# ====================== DATA POOLS FOR REALISTIC VARIETY ======================
first_names = [
    "John", "Emily", "Michael", "Sarah", "David", "Lisa", "Robert", "Jennifer", "James", "Karen",
    "Alex", "Maria", "Thomas", "Amanda", "Ryan", "Jessica", "Daniel", "Nicole", "Kevin", "Stephanie",
    "Chris", "Emma", "Andrew", "Olivia", "Matthew", "Sophia", "Joseph", "Isabella", "William", "Ava",
    "Anthony", "Mia", "Joshua", "Charlotte", "Benjamin", "Amelia", "Ethan", "Abigail", "Alexander", "Elizabeth"
]

last_names = [
    "Smith", "Davis", "Brown", "Johnson", "Wilson", "Garcia", "Martinez", "Lee", "Anderson", "White",
    "Thompson", "Rodriguez", "Clark", "Taylor", "Miller", "Moore", "Harris", "Jackson", "Wright", "Lopez",
    "Walker", "Hall", "Allen", "Young", "King", "Scott", "Green", "Adams", "Baker", "Nelson"
]

departments = ["Engineering", "Marketing", "Sales", "HR", "Finance", "Operations", "Product", "Design", "IT Support"]

# Department-specific positions for realism
dept_positions = {
    "Engineering": ["Software Engineer", "Senior Developer", "Junior Developer", "DevOps Engineer", "QA Engineer", "Engineering Manager", "CTO"],
    "Marketing": ["Marketing Specialist", "Content Specialist", "Digital Marketing Manager", "VP Marketing", "SEO Analyst"],
    "Sales": ["Sales Representative", "Account Executive", "Sales Manager", "VP Sales"],
    "HR": ["HR Specialist", "Recruiter", "HR Manager"],
    "Finance": ["Financial Analyst", "Senior Accountant", "Finance Manager"],
    "Operations": ["Operations Analyst", "Operations Manager"],
    "Product": ["Product Manager", "Product Owner"],
    "Design": ["UI/UX Designer", "Graphic Designer"],
    "IT Support": ["IT Support Specialist", "System Administrator"]
}

locations = ["New York", "Los Angeles", "Chicago", "Austin", "Miami", "Seattle", "Denver", "Phoenix", "Boston", "San Francisco"]

skills_pool = [
    "JavaScript", "Python", "React", "Node.js", "AWS", "Docker", "Kubernetes", "SQL", "Leadership",
    "Digital Marketing", "SEO", "Analytics", "Strategy", "Sales Strategy", "Recruitment", "Financial Modeling",
    "Team Management", "Project Management", "UI/UX", "Cloud Architecture", "Salesforce"
]

# Generate 200 employees
NUM_EMPLOYEES = 200
employees = []
used_names = set()
manager_candidates = []  # Will collect potential managers later

for i in range(NUM_EMPLOYEES):
    # Unique name
    while True:
        first = random.choice(first_names)
        last = random.choice(last_names)
        full_name = f"{first} {last}"
        if full_name not in used_names:
            used_names.add(full_name)
            break

    # Choose department and realistic position
    department = random.choice(departments)
    position = random.choice(dept_positions[department])

    # Generate employee
    emp = {
        "id": i + 1,
        "firstName": first,
        "lastName": last,
        "email": f"{first.lower()}.{last.lower()}{i+1 if i >= 20 else ''}@company.com",
        "department": department,
        "position": position,
        "salary": random.randint(55000, 185000),
        "hireDate": (datetime(2017, 1, 1) + timedelta(days=random.randint(0, 2300))).strftime("%Y-%m-%d"),
        "age": random.randint(23, 58),
        "location": random.choice(locations),
        "performanceRating": round(random.uniform(3.5, 4.9), 1),
        "projectsCompleted": random.randint(3, 28),
        "isActive": random.choices([True, False], weights=[90, 10])[0],
        "skills": random.sample(skills_pool, k=random.randint(2, 5)),
        "manager": None  # Will be set later for realism
    }

    employees.append(emp)
    if position in ["CTO", "VP Marketing", "VP Sales", "Engineering Manager", "HR Manager", "Finance Manager", "Sales Manager"]:
        manager_candidates.append(emp["firstName"] + " " + emp["lastName"])

# Assign realistic managers (top-level keep null)
for emp in employees:
    if emp["position"] not in ["CTO", "VP Marketing", "VP Sales", "HR Manager", "Finance Manager"] and manager_candidates:
        emp["manager"] = random.choice(manager_candidates)

# Save the file
data = {"employees": employees}
with open("200_employees_realistic.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print(f"✅ Successfully generated 200_employees_realistic.json with {NUM_EMPLOYEES} employees!")
print("Much more realistic variety in departments, positions, emails, skills, managers, etc.")
print("Ready for your robustness testing 🚀")