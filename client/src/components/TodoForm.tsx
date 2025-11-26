/* eslint-disable @typescript-eslint/no-explicit-any */
import { Button, Flex, Input, Spinner } from "@chakra-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState, useRef } from "react";
import { IoMdAdd } from "react-icons/io";
import { BASE_URL } from "../App";

const TodoForm = () => {
  const [newTodo, setNewTodo] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();

  const { mutate: createTodo, isPending: isCreating } = useMutation({
    mutationKey: ["createTodo"],
    mutationFn: async () => {
      const res = await fetch(BASE_URL+`/todos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ body: newTodo }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Something went wrong.");

      return data;
    },

    onSuccess: () => {
      setNewTodo("");
      inputRef.current?.focus();
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },

    onError: (error: any) => {
      alert(error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    createTodo();
  };

  return (
    <form onSubmit={handleSubmit}>
      <Flex gap={2}>
        <Input
          ref={inputRef}
          type="text"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
        />

        <Button
          type="submit"
          mx={2}
          _active={{ transform: "scale(.97)" }}
          isDisabled={isCreating}
        >
          {isCreating ? <Spinner size="xs" /> : <IoMdAdd size={24} />}
        </Button>
      </Flex>
    </form>
  );
};

export default TodoForm;
