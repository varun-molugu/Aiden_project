import sqlite3

DB = 'g:/Aiden_project/devops_Project/devops_incidents.db'

def run():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    cur = db.cursor()

    while True:
        print("\n=== DevOps IMS - DB Query Tool ===")
        print("1. Show all users")
        print("2. Show all tickets")
        print("3. Show tickets by status")
        print("4. Show ticket count by status")
        print("5. Custom SQL query")
        print("0. Exit")
        choice = input("\nEnter choice: ").strip()

        if choice == '1':
            rows = cur.execute("SELECT id, name, email, role FROM users").fetchall()
            print(f"\n{'ID':<5} {'Name':<15} {'Email':<30} {'Role'}")
            print("-" * 60)
            for r in rows:
                print(f"{r['id']:<5} {r['name']:<15} {r['email']:<30} {r['role']}")

        elif choice == '2':
            rows = cur.execute("""
                SELECT t.id, t.title, t.priority, t.status, t.assigned_to, u.name as creator
                FROM tickets t JOIN users u ON t.created_by = u.id
            """).fetchall()
            print(f"\n{'ID':<5} {'Title':<40} {'Priority':<10} {'Status':<20} {'Assigned To':<15} {'Created By'}")
            print("-" * 110)
            for r in rows:
                print(f"{r['id']:<5} {r['title'][:38]:<40} {r['priority']:<10} {r['status']:<20} {str(r['assigned_to']):<15} {r['creator']}")

        elif choice == '3':
            status = input("Enter status (Pending Approval / Approved / Assigned / In Progress / Resolved / Rejected): ").strip()
            rows = cur.execute("SELECT id, title, priority, assigned_to FROM tickets WHERE status = ?", (status,)).fetchall()
            print(f"\n{'ID':<5} {'Title':<40} {'Priority':<10} {'Assigned To'}")
            print("-" * 75)
            for r in rows:
                print(f"{r['id']:<5} {r['title'][:38]:<40} {r['priority']:<10} {str(r['assigned_to'])}")
            if not rows:
                print("No tickets found.")

        elif choice == '4':
            rows = cur.execute("SELECT status, COUNT(*) as count FROM tickets GROUP BY status").fetchall()
            print(f"\n{'Status':<25} {'Count'}")
            print("-" * 35)
            for r in rows:
                print(f"{r['status']:<25} {r['count']}")

        elif choice == '5':
            sql = input("Enter SQL: ").strip()
            try:
                rows = cur.execute(sql).fetchall()
                if rows:
                    print("\n" + " | ".join(rows[0].keys()))
                    print("-" * 60)
                    for r in rows:
                        print(" | ".join(str(v) for v in dict(r).values()))
                else:
                    print("No results.")
            except Exception as e:
                print(f"Error: {e}")

        elif choice == '0':
            print("Bye!")
            break
        else:
            print("Invalid choice.")

    db.close()

if __name__ == '__main__':
    run()
