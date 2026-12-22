import express from "express";
import { buildSchema } from "graphql";
import { createHandler } from "graphql-http/lib/use/express";

// 1. Create Express application
const app = express();

// 2. Sample in-memory data
let users = [
    { id: "1", name: "Arpit", email: "arpit@gmail.com" },
    { id: "2", name: "Rahul", email: "rahul@gmail.com" }
];

// 3. Define GraphQL Schema
const schema = buildSchema(`
    type User {
        id: ID!
        name: String!
        email: String!
    }

    type Query {
        getUsers: [User]
        getUser(id: ID!): User
    }

    type Mutation {
        addUser(name: String!, email: String!): User
        deleteUser(id: ID!): String
    }
`);

// 4. Define Resolvers
const root = {
    getUsers: () => users,

    getUser: ({ id }) => {
        return users.find(user => user.id === id);
    },

    addUser: ({ name, email }) => {
        const newUser = {
            id: String(Date.now()),
            name,
            email
        };

        users.push(newUser);
        return newUser;
    },

    deleteUser: ({ id }) => {
        const userExists = users.some(user => user.id === id);

        if (!userExists) {
            return "User not found";
        }

        users = users.filter(user => user.id !== id);
        return "User deleted successfully";
    }
};

// 5. Mount GraphQL endpoint
app.all("/graphql", createHandler({
    schema: schema,
    rootValue: root
}));

// 6. Start server
const PORT = 4000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/graphql`);
});