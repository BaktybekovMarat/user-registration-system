import { dataBaseConnect, closeDB } from "../src/config/dataBase.js";
import { UserModel } from "../src/models/User.js";
import type { Role } from "../src/types/userTypes.js";

const PASSWORD = "Password123!";

const users: {
  email: string;
  username: string;
  roles: Role[];
  firstName: string;
  lastName: string;
}[] = [
  { email: "user@example.com", username: "normaluser", roles: ["user"], firstName: "Normal", lastName: "User" },
  { email: "admin@example.com", username: "adminuser", roles: ["admin"], firstName: "Admin", lastName: "User" },
];

async function seed(): Promise<void> {
  await dataBaseConnect();
  console.log("Database:", UserModel.db.name);

  try {
    for (const u of users) {
      const exists = await UserModel.findOne({
        $or: [{ email: u.email }, { username: u.username }],
      });

      if (exists) {
        console.log(`skip    ${u.email} (already exists)`);
        continue;
      }

      await UserModel.create({
        email: u.email,
        username: u.username,
        password: PASSWORD,
        roles: u.roles,
        profile: { firstName: u.firstName, lastName: u.lastName },
        isEmailVerified: true,
      });
      console.log(`created ${u.email} (${u.roles.join(", ")})`);
    }
  } finally {
    await closeDB();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
