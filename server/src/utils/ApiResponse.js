export class ApiResponse {
  static success(res, data, statusCode = 200, meta) {
    const response = {
      success: true,
      data,
      ...(meta && { meta }),
    };
    return res.status(statusCode).json(response);
  }

  static created(res, data) {
    return ApiResponse.success(res, data, 201);
  }

  static noContent(res) {
    return res.status(204).send();
  }
}

