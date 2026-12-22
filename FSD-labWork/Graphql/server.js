import express from "express";
import { buildSchema } from "graphql";
import { createhandler } from "graphql-http/lib/use/express";

//sample in meemory data 
// define the greaphq; scheme (type, queries, mutaions)
//define resolvers {function that return the datea 
// mount the graphql endpoint