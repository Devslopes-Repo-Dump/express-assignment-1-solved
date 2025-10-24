import express from "express";
import { prisma } from "../prisma/prisma-instance";
import { errorHandleMiddleware } from "./error-handler";
import "express-async-errors";

const app = express();
app.use(express.json());
// All code should go below this line

app.get("/", (_req, res) => {
  res.json({ message: "Hello World!" }).status(200); // the 'status' is unnecessary but wanted to show you how to define a status
});

app.get("/dogs", async (_req, res) => {
  const dogs = await prisma.dog.findMany();

  res.status(200).json(dogs);
});

app.get("/dogs/:id", async (req, res) => {
  const id = await Promise.resolve(req.params)
    .then((params) => params.id)
    .then(parseInt)
    .then((id) => {
      if (isNaN(id)) {
        throw new Error("id should be a number");
      }
      return id;
    })
    .catch(() => null);

  if (id === null) {
    return res
      .status(400)
      .send({ message: "id should be a number" });
  }

  const dog = await prisma.dog.findFirst({
    where: {
      id,
    },
  });
  if (!dog) {
    return res
      .status(204)
      .json({ message: "dog not found" });
  }
  return res.status(200).json(dog);
});

app.post("/dogs", async (req, res) => {
  const {
    name,
    age: unparsedAge,
    breed,
    description,
  } = req.body;
  const errors = [] as string[];

  if (typeof name !== "string") {
    errors.push("name should be a string");
  }
  if (typeof breed !== "string") {
    errors.push("breed should be a string");
  }
  if (typeof description !== "string") {
    errors.push("description should be a string");
  }

  const age = await Promise.resolve(unparsedAge)
    .then((n) => parseInt(n))
    .then((age) => (Number.isNaN(age) ? null : age))
    .catch(() => null);

  const invalidKeys = Object.keys(req.body).filter(
    (key: string) =>
      !["name", "age", "breed", "description"].includes(key)
  );
  if (invalidKeys.length) {
    invalidKeys.forEach((key) => {
      errors.push(`'${key}' is not a valid key`);
    });
  }

  if (typeof age !== "number") {
    errors.push("age should be a number");
  }

  if (errors.length > 0) {
    return res.status(400).send({ errors });
  }

  const dog = await prisma.dog.create({
    data: {
      name,
      breed,
      description,
      age: 1,
    },
  });
  return res.status(201).json(dog);
});

app.patch("/dogs/:id", async (req, res) => {
  const data = req.body;
  const id = req.params.id;
  // const { name, breed, age, description } = data;
  const errors = [] as string[];
  for (const key in data) {
    if (
      !["name", "age", "breed", "description"].includes(key)
    ) {
      errors.push(`'${key}' is not a valid key`);
    }
  }
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const updateDto: Partial<{
    name: string;
    age: number;
    breed: string;
    description: string;
  }> = {};

  for (const key in data) {
    if (key === "age") {
      updateDto["age"] = parseInt(data[key]);
      continue;
    }
    updateDto[key as "name" | "breed" | "description"] =
      data[key];
  }

  const updatedDog = await prisma.dog.update({
    where: {
      id: parseInt(id),
    },
    data: {
      ...updateDto,
    },
  });

  return res.status(201).json(updatedDog);
});

app.delete("/dogs/:id", async (req, res) => {
  const id = await Promise.resolve(req.params.id)
    .then((id) => parseInt(id))
    .then((id) => (Number.isNaN(id) ? null : id))
    .catch(() => null);

  if (id === null) {
    return res
      .status(400)
      .send({ message: "id should be a number" });
  }

  const deleteResult = await prisma.dog
    .delete({
      where: {
        id,
      },
    })
    .catch(() => null);
  if (!deleteResult) {
    return res
      .status(204)
      .json({ message: "dog not found" });
  }
  return res.json(deleteResult);
});

// all your code should go above this line
app.use(errorHandleMiddleware);

const port = process.env.NODE_ENV === "test" ? 3001 : 3000;
app.listen(port, () =>
  console.log(`
🚀 Server ready at: http://localhost:${port}
`)
);
