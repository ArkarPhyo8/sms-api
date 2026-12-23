const successResponse = {
  description: "Request completed successfully.",
  content: {
    "application/json": {
      schema: {
        $ref: "#/components/schemas/ApiSuccessResponse",
      },
    },
  },
};

const createdResponse = {
  description: "Resource created successfully.",
  content: {
    "application/json": {
      schema: {
        $ref: "#/components/schemas/ApiSuccessResponse",
      },
    },
  },
};

const errorResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: {
        $ref: "#/components/schemas/ApiErrorResponse",
      },
    },
  },
});

const errorResponses = {
  "400": errorResponse("Invalid request."),
  "401": errorResponse("Authentication required or credentials invalid."),
  "404": errorResponse("Resource not found."),
  "500": errorResponse("Internal server error."),
};

const resourceRoutes = [
  ["school", "Schools", false],
  ["user", "Users", true],
  ["teacher", "Teachers", true],
  ["student", "Students", true],
  ["parent", "Parents", true],
  ["grade-level", "Grade levels", true],
  ["class", "Classes", true],
  ["subject", "Subjects", true],
  ["academic-year", "Academic years", true],
  ["term", "Terms", true],
  ["time-table", "Timetables", true],
  ["attendance", "Attendance", true],
  ["exam", "Exams", true],
  ["exam-result", "Exam results", true],
  ["fee-structure", "Fee structures", true],
  ["fee-payment", "Fee payments", true],
  ["book", "Books", true],
  ["book-issue", "Book issues", true],
] as const;

function toSingular(tag: string): string {
  const irregulars: Record<string, string> = {
    Classes: "Class",
    "Grade levels": "Grade level",
    Attendance: "Attendance",
  };

  if (irregulars[tag]) return irregulars[tag];
  if (tag.endsWith("ies")) return `${tag.slice(0, -3)}y`;
  if (tag.endsWith("s")) return tag.slice(0, -1);
  return tag;
}

const listQueryParameters = [
  {
    name: "page",
    in: "query",
    required: false,
    description: "Page number (starts at 1).",
    schema: { type: "integer", minimum: 1, default: 1 },
  },
  {
    name: "limit",
    in: "query",
    required: false,
    description: "Number of items per page.",
    schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
  },
  {
    name: "search",
    in: "query",
    required: false,
    description: "Optional search keyword.",
    schema: { type: "string" },
  },
];

const paths: Record<string, Record<string, unknown>> = {
  "/api/auth/login": {
    post: {
      tags: ["Authentication"],
      summary: "Log in",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "password"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "superadmin@gmail.com",
                },
                password: {
                  type: "string",
                  format: "password",
                  example: "admin123",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": successResponse,
        "400": errorResponses["400"],
        "401": errorResponses["401"],
      },
    },
  },
  "/api/auth/refresh-token": {
    post: {
      tags: ["Authentication"],
      summary: "Refresh access token",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["refreshToken"],
              properties: { refreshToken: { type: "string" } },
            },
          },
        },
      },
      responses: {
        "200": successResponse,
        "400": errorResponses["400"],
        "500": errorResponses["500"],
      },
    },
  },
  "/api/auth/logout ": {
    post: {
      tags: ["Authentication"],
      summary: "Log out",
      security: [],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: { refreshToken: { type: "string" } },
            },
          },
        },
      },
      responses: { "200": successResponse, "500": errorResponses["500"] },
    },
  },

  "/api/auth/change-password": {
    post: {
      tags: ["Authentication"],
      summary: "Change password",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["userId", "oldPassword", "newPassword"],
              properties: {
                userId: { type: "string" },
                oldPassword: { type: "string" },
                newPassword: { type: "string" },
              },
            },
          },
        },
      },
      responses: {
        "200": successResponse,
        "400": errorResponses["400"],
        "401": errorResponses["401"],
        "404": errorResponses["404"],
      },
    },
  },
};

for (const [resource, tag, supportsGetById] of resourceRoutes) {
  const collectionPath = `/api/${resource}`;
  const itemPath = `${collectionPath}/{id}`;
  const singularTag = toSingular(tag);
  const lowerTag = tag.toLowerCase();
  const lowerSingular = singularTag.toLowerCase();

  const body = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          description: `Request fields depend on the ${lowerSingular} resource.`,
          additionalProperties: true,
        },
      },
    },
  };

  const idParameter = {
    name: "id",
    in: "path",
    required: true,
    description: `Unique identifier of the ${lowerSingular}.`,
    schema: { type: "string" },
  };

  paths[collectionPath] = {
    get: {
      tags: [tag],
      summary: `List ${tag.toLowerCase()}`,
      parameters: listQueryParameters,
      responses: { "200": successResponse, ...errorResponses },
    },
    post: {
      tags: [tag],
      summary: `Create ${singularTag.toLowerCase()}`,
      requestBody: body,
      responses: { "201": successResponse, ...errorResponses },
    },
  };

  const itemOperations: Record<string, unknown> = {
    put: {
      tags: [tag],
      summary: `Update ${lowerSingular}`,
      parameters: [idParameter],
      requestBody: body,
      responses: { "200": successResponse, ...errorResponses },
    },
    delete: {
      tags: [tag],
      summary: `Delete ${lowerSingular}`,
      parameters: [idParameter],
      responses: { "200": successResponse, ...errorResponses },
    },
  };

  if (supportsGetById) {
    itemOperations.get = {
      tags: [tag],
      summary: `Get ${lowerSingular} by ID`,
      parameters: [idParameter],
      responses: { "200": successResponse, ...errorResponses },
    };
  }
  paths[itemPath] = itemOperations;
}

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "SMS API",
    version: "1.0.0",
    description: "API documentation for the school management system.",
  },
  servers: [{ url: "/", description: "Current server" }],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  tags: [
    { name: "Authentication" },
    ...resourceRoutes.map(([, name]) => ({ name })),
  ],
  paths,
};
