const prisma = require("../prisma.js");
const { DEFAULT_PERMISSION_KEYS } = require("../permissions/permissionCatalog.js");

const seedPermissions = async () => {
  const permissions = Object.entries(DEFAULT_PERMISSION_KEYS).flatMap(([role, permissionKeys]) => (
    permissionKeys.map((permissionKey) => ({ role, permissionKey }))
  ));

  await prisma.rolePermission.createMany({
    data: permissions,
    skipDuplicates: true,
  });
};

seedPermissions()
  .catch((error) => {
    console.error("Failed to seed default role permissions", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
