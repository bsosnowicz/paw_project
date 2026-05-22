import { User, UserRole } from '../types/User';

const ROLES: Record<UserRole, string> = { admin: 'Admin', developer: 'Developer', devops: 'DevOps' };

const MOCK_USERS: User[] = [
  { id: 'user-1', firstName: 'Jan',   lastName: 'Kowalski',   role: 'admin'     },
  { id: 'user-2', firstName: 'Anna',  lastName: 'Nowak',      role: 'developer' },
  { id: 'user-3', firstName: 'Piotr', lastName: 'Wiśniewski', role: 'devops'    },
];

export class UserService {
  getLoggedUser(): User {
    return MOCK_USERS[0];
  }

  getFullName(): string {
    const u = this.getLoggedUser();
    return `${u.firstName} ${u.lastName}`;
  }

  getAllUsers(): User[] {
    return MOCK_USERS;
  }

  getAssignableUsers(): User[] {
    return MOCK_USERS.filter(u => u.role === 'developer' || u.role === 'devops');
  }

  getUserById(id: string): User | undefined {
    return MOCK_USERS.find(u => u.id === id);
  }

  getRoleLabel(role: UserRole): string {
    return ROLES[role];
  }
}

export const userService = new UserService();
