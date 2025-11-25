package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/gofiber/fiber/v2"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
) 

type Todo struct {
	ID        primitive.ObjectID `json:"id" bson:"_id,omitempty"`
	Completed bool               `json:"completed"`
	Body      string             `json:"body"`
}

var collection *mongo.Collection

func main() {
	fmt.Println("Starting server...")

	err := godotenv.Load(".env")
	if err != nil {
		log.Fatal("Error loading .env file:", err)
	}

	MONGODB_URL := os.Getenv("MONGODB_URL")
	clientOptions := options.Client().ApplyURI(MONGODB_URL)

	client, err := mongo.Connect(context.Background(), clientOptions)
	if err != nil {
		log.Fatal(err)
	}

	defer client.Disconnect(context.Background())

	err = client.Ping(context.Background(), nil)
	if err != nil {
		log.Fatal(err)
	}

	fmt.Println("Connected to MongoDB")
	collection = client.Database("go-api").Collection("todos")

	app := fiber.New()

	app.Get("/api/todos", getTodos)
	app.Post("/api/todos", createTodo)
	app.Patch("/api/todos/:id", updateTodo)
	app.Delete("/api/todos/:id", deleteTodo)

	port := os.Getenv("PORT")
	if port == "" {
		port = "5000"
	}

	log.Fatal(app.Listen("0.0.0.0:" + port))
}

func getTodos(c *fiber.Ctx) error {
	var todos []Todo

	cursor, err := collection.Find(context.Background(), bson.M{})
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Cannot fetch todos"})
	}
	defer cursor.Close(context.Background())

	for cursor.Next(context.Background()) {
		var todo Todo
		if err := cursor.Decode(&todo); err != nil {
			return c.Status(500).JSON(fiber.Map{"error": "Error decoding todo"})
		}
		todos = append(todos, todo)
	}
	return c.JSON(todos)
}

func createTodo(c *fiber.Ctx) error {
	todo := new(Todo)
	if err := c.BodyParser(todo); err != nil {
		return err
	}
	if todo.Body == "" {
		return c.Status(400).JSON(fiber.Map{"error":"Todo body cannote be empty"})
	}
	inertResult, err :=collection.InsertOne(context.Background(),todo)
	if err !=nil {
		return err
	}
	todo.ID =inertResult.InsertedID.(primitive.ObjectID)
	return c.Status(200).JSON(todo)
}

func updateTodo(c *fiber.Ctx) error {
    id := c.Params("id")
    objectID, err := primitive.ObjectIDFromHex(id)
    if err != nil {
        return c.Status(400).JSON(fiber.Map{"error": "Invalid todo ID"})
    }
    // Parse request body
    var data struct {
        Completed *bool  `json:"completed,omitempty"`
        Body      string `json:"body,omitempty"`
    }
    if err := c.BodyParser(&data); err != nil {
        return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
    }
    update := bson.M{}
    if data.Completed != nil {
        update["completed"] = *data.Completed
    }
    if data.Body != "" {
        update["body"] = data.Body
    }
    if len(update) == 0 {
        return c.Status(400).JSON(fiber.Map{"error": "Nothing to update"})
    }
    _, err = collection.UpdateOne(context.Background(),
        bson.M{"_id": objectID},
        bson.M{"$set": update},
    )
    if err != nil {
        return c.Status(500).JSON(fiber.Map{"error": "Failed to update todo"})
    }
    return c.JSON(fiber.Map{"success": true})
}

func deleteTodo(c *fiber.Ctx) error {
    id := c.Params("id")
    objectID, err := primitive.ObjectIDFromHex(id)
    if err != nil {
        return c.Status(400).JSON(fiber.Map{"error": "Invalid todo ID"})
    }
    result, err := collection.DeleteOne(context.Background(), bson.M{"_id": objectID})
    if err != nil {
        return c.Status(500).JSON(fiber.Map{"error": "Failed to delete todo"})
    }
    if result.DeletedCount == 0 {
        return c.Status(404).JSON(fiber.Map{"error": "Todo not found"})
    }
    return c.JSON(fiber.Map{"success": true})
}
