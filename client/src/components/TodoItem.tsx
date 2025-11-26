import { Badge, Box, Button, Flex, Input, Spinner, Text } from "@chakra-ui/react";
import { FaCheckCircle } from "react-icons/fa";
import { MdDelete, MdEdit } from "react-icons/md";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import type { Todo } from "./TodoList";

const TodoItem = ({ todo }: { todo: Todo }) => {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [bodyInput, setBodyInput] = useState(todo.body);

  // Complete a todo
  const { mutate: updateTodo, isPending: isUpdating } = useMutation({
    mutationKey: ["updateTodo", todo._id],
    mutationFn: async () => {
      if (todo.completed) {
        alert("Todo is already completed");
        return;
      }
      const res = await fetch(`http://localhost:5000/api/todos/${todo._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
  });

  // Delete a todo
  const { mutate: deleteTodo, isPending: isDeleting } = useMutation({
    mutationKey: ["deleteTodo", todo._id],
    mutationFn: async () => {
      const res = await fetch(`http://localhost:5000/api/todos/${todo._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
  });

  // Edit todo body
  const { mutate: editTodo, isPending: isEditingPending } = useMutation({
    mutationKey: ["editTodo", todo._id],
    mutationFn: async (body: string) => {
      const res = await fetch(`http://localhost:5000/api/todos/${todo._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      setIsEditing(false);
    },
  });

  return (
    <Flex gap={2} alignItems={"center"}>
      <Flex
        flex={1}
        alignItems={"center"}
        border={"1px"}
        borderColor={"gray.600"}
        p={2}
        borderRadius={"lg"}
        justifyContent={"space-between"}
      >
        {/* Edit Input or Text */}
        {isEditing ? (
          <Flex w="100%" alignItems="center" gap={2}>
            <Input
              value={bodyInput}
              onChange={(e) => setBodyInput(e.target.value)}
              size="sm"
              isDisabled={isEditingPending}
            />
            <Button
              size="sm"
              colorScheme="blue"
              onClick={() => editTodo(bodyInput)}
              isLoading={isEditingPending}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              colorScheme="gray"
              onClick={() => {
                setIsEditing(false);
                setBodyInput(todo.body);
              }}
            >
              Cancel
            </Button>
          </Flex>
        ) : (
          <Flex alignItems="center" gap={2}>
            <Text
              color={todo.completed ? "green.200" : "yellow.100"}
              textDecoration={todo.completed ? "line-through" : "none"}
            >
              {todo.body}
            </Text>
            <Box color="blue.400" cursor="pointer" onClick={() => setIsEditing(true)}>
              <MdEdit size={18} />
            </Box>
          </Flex>
        )}
        {todo.completed && (
          <Badge ml='1' colorScheme='green'>
            Done
          </Badge>
        )}
        {!todo.completed && (
          <Badge ml='1' colorScheme='yellow'>
            In Progress
          </Badge>
        )}
      </Flex>
      <Flex gap={2} alignItems={"center"}>
        <Box color={"green.500"} cursor={"pointer"} onClick={() => updateTodo()}>
          {!isUpdating && <FaCheckCircle size={20} />}
          {isUpdating && <Spinner size={"sm"} />}
        </Box>
        <Box color={"red.500"} cursor={"pointer"} onClick={() => deleteTodo()}>
          {!isDeleting && <MdDelete size={25} />}
          {isDeleting && <Spinner size={"sm"} />}
        </Box>
      </Flex>
    </Flex>
  );
};

export default TodoItem;